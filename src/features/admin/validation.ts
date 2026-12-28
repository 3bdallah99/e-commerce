import { isValidUuid } from "@/features/cart/cart-cookie";
import { isServiceType, type ServiceType } from "@/features/catalog/categories";
import type { ProductField } from "@/features/catalog/field-answers";
import {
  type FulfillmentStatusKey,
  isFulfillmentStatus,
} from "@/features/orders/status";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAR_DECIMAL_PATTERN = /^(\d{1,6})(?:\.(\d{1,2}))?$/;

/**
 * Converts a SAR decimal input string (e.g. "185" or "185.50") to exact integer
 * halalas (`priceMinor`) using pure integer math — never floating-point.
 */
export function parseSarToMinor(raw: unknown): number | null {
  const cleaned = String(raw ?? "").trim();
  const match = SAR_DECIMAL_PATTERN.exec(cleaned);
  if (!match) return null;

  const whole = Number.parseInt(match[1], 10);
  const fraction = Number.parseInt((match[2] ?? "").padEnd(2, "0"), 10);
  const totalMinor = whole * 100 + fraction;

  if (!Number.isSafeInteger(totalMinor) || totalMinor < 0) {
    return null;
  }
  return totalMinor;
}

export function formatMinorToSarInput(priceMinor: number): string {
  const safe = Math.max(0, Math.trunc(priceMinor));
  const whole = Math.floor(safe / 100);
  const fraction = String(safe % 100).padStart(2, "0");
  return `${whole}.${fraction}`;
}

export function parseNonNegativeStock(raw: unknown): number | null {
  const cleaned = String(raw ?? "").trim();
  if (!/^\d{1,6}$/.test(cleaned)) return null;
  const parsed = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return null;
  return parsed;
}

export type ValidatedProductInput = {
  slug: string;
  name: string;
  description: string;
  serviceType: ServiceType;
  gameTitle: string;
  platform: string;
  deliveryLabel: string;
  rentalDuration: string | null;
  imageUrl: string | null;
  bannerUrl: string | null;
  priceMinor: number;
  stock: number;
  featured: boolean;
  active: boolean;
};

function isSafePublicAssetPath(path: string): boolean {
  return (
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("\\") &&
    !/\p{Cc}/u.test(path)
  );
}

export type ProductValidationResult =
  { ok: true; data: ValidatedProductInput } | { ok: false; error: string };

export function validateAdminProductInput(raw: {
  slug: unknown;
  name: unknown;
  description: unknown;
  serviceType: unknown;
  gameTitle: unknown;
  platform: unknown;
  deliveryLabel: unknown;
  rentalDuration: unknown;
  imageUrl: unknown;
  bannerUrl: unknown;
  priceSar: unknown;
  stock: unknown;
  featured: unknown;
  active: unknown;
}): ProductValidationResult {
  const slug = String(raw.slug ?? "")
    .trim()
    .toLowerCase();
  const name = String(raw.name ?? "").trim();
  const description = String(raw.description ?? "").trim();
  const rawService = String(raw.serviceType ?? "")
    .trim()
    .toLowerCase();
  const gameTitle = String(raw.gameTitle ?? "").trim();
  const platform = String(raw.platform ?? "").trim();
  const deliveryLabel = String(raw.deliveryLabel ?? "").trim();
  const rentalDurationRaw = String(raw.rentalDuration ?? "").trim();
  const imageUrlRaw = String(raw.imageUrl ?? "").trim();
  const bannerUrlRaw = String(raw.bannerUrl ?? "").trim();
  const priceMinor = parseSarToMinor(raw.priceSar);
  const stock = parseNonNegativeStock(raw.stock);

  if (!slug || slug.length > 90 || !SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      error:
        "الرابط المختصر (Slug) يجب أن يتكون من أحرف إنجليزية صغيرة وأرقام وشرطات فقط (مثال: pubg-mobile-uc-1800).",
    };
  }

  if (name.length < 3 || name.length > 160) {
    return {
      ok: false,
      error: "يرجى إدخال اسم العرض باللغة العربية (3 أحرف على الأقل).",
    };
  }

  if (!isServiceType(rawService)) {
    return {
      ok: false,
      error: "نوع الخدمة المختار غير صالح.",
    };
  }

  if (!platform || platform.length > 80) {
    return {
      ok: false,
      error: "يرجى تحديد المنصة المدعومة (مثال: Android / iOS أو PS5 / Xbox).",
    };
  }

  if (!deliveryLabel || deliveryLabel.length > 100) {
    return {
      ok: false,
      error: "يرجى إدخال وصف طريقة التسليم.",
    };
  }

  if (priceMinor === null || priceMinor <= 0) {
    return {
      ok: false,
      error: "يرجى إدخال سعر صحيح بالريال السعودي أكبر من صفر (مثال: 52.00).",
    };
  }

  if (stock === null) {
    return {
      ok: false,
      error: "يرجى إدخال كمية مخزون صحيحة (0 أو أكثر).",
    };
  }

  if (
    (imageUrlRaw && !isSafePublicAssetPath(imageUrlRaw)) ||
    (bannerUrlRaw && !isSafePublicAssetPath(bannerUrlRaw))
  ) {
    return {
      ok: false,
      error:
        "مسار الصورة يجب أن يبدأ بـ / داخل مجلد public (مثال: /products/pubg-uc-660.svg).",
    };
  }

  const toBool = (val: unknown) =>
    val === true || val === "true" || val === "on" || val === "1";

  return {
    ok: true,
    data: {
      slug,
      name,
      description: description.slice(0, 1000),
      serviceType: rawService,
      gameTitle: gameTitle.slice(0, 80),
      platform,
      deliveryLabel,
      rentalDuration: rentalDurationRaw ? rentalDurationRaw.slice(0, 60) : null,
      imageUrl: imageUrlRaw || null,
      bannerUrl: bannerUrlRaw || null,
      priceMinor,
      stock,
      featured: toBool(raw.featured),
      active: toBool(raw.active),
    },
  };
}

export const MAX_PRODUCT_FIELDS = 10;
const MAX_LABEL_LENGTH = 100;
const MAX_OPTIONS = 30;

const FIELD_TYPES: Record<ProductField["type"], true> = {
  short_text: true,
  long_text: true,
  number: true,
  select: true,
};

export type ValidatedProductField = Omit<ProductField, "id"> & {
  /** Null for a question that is not saved yet. */
  id: string | null;
};

function isFieldType(value: unknown): value is ProductField["type"] {
  return typeof value === "string" && Object.hasOwn(FIELD_TYPES, value);
}

/** Checks the questions an admin set for a product, sent as JSON. */
export function validateProductFields(
  raw: unknown,
): { ok: true; data: ValidatedProductField[] } | { ok: false; error: string } {
  let list: unknown;
  try {
    list = JSON.parse(String(raw ?? ""));
  } catch {
    list = null;
  }
  if (!Array.isArray(list) || list.length > MAX_PRODUCT_FIELDS) {
    return {
      ok: false,
      error: `أسئلة العميل غير صالحة. الحد الأقصى ${MAX_PRODUCT_FIELDS} أسئلة.`,
    };
  }

  const data: ValidatedProductField[] = [];
  for (const [index, item] of list.entries()) {
    const { id, label, type, required, options } = (item ?? {}) as Record<
      string,
      unknown
    >;
    const name = typeof label === "string" ? label.trim() : "";
    if (!name || name.length > MAX_LABEL_LENGTH) {
      return {
        ok: false,
        error: `اكتب نص السؤال ${index + 1} بما لا يزيد على ${MAX_LABEL_LENGTH} حرف.`,
      };
    }
    if (!isFieldType(type)) {
      return { ok: false, error: `نوع إجابة السؤال ${index + 1} غير صالح.` };
    }

    let choices: string[] = [];
    if (type === "select") {
      if (
        !Array.isArray(options) ||
        options.some((option) => typeof option !== "string")
      ) {
        return {
          ok: false,
          error: `أضف من اختيارين إلى ${MAX_OPTIONS} اختياراً للسؤال ${index + 1}.`,
        };
      }
      choices = [
        ...new Set(options.map((option) => option.trim()).filter(Boolean)),
      ];
      if (
        choices.length < 2 ||
        choices.length > MAX_OPTIONS ||
        choices.some((choice) => choice.length > MAX_LABEL_LENGTH)
      ) {
        return {
          ok: false,
          error: `أضف من اختيارين إلى ${MAX_OPTIONS} اختياراً للسؤال ${index + 1}.`,
        };
      }
    }

    data.push({
      id: typeof id === "string" && isValidUuid(id) ? id : null,
      label: name,
      type,
      required: required === true,
      options: choices,
    });
  }
  return { ok: true, data };
}

export type ValidatedFulfillmentInput = {
  fulfillmentStatus: FulfillmentStatusKey;
  fulfillmentNote: string;
  rentalExpiresAt: Date | null;
};

export function validateFulfillmentInput(raw: {
  fulfillmentStatus: unknown;
  fulfillmentNote: unknown;
  rentalExpiresAt: unknown;
  rentalPresetDays?: unknown;
}):
  | { ok: true; data: ValidatedFulfillmentInput }
  | { ok: false; error: string } {
  const statusStr = String(raw.fulfillmentStatus ?? "")
    .trim()
    .toLowerCase();
  if (!isFulfillmentStatus(statusStr)) {
    return { ok: false, error: "حالة التنفيذ المختارة غير صالحة." };
  }

  const fulfillmentNote = String(raw.fulfillmentNote ?? "")
    .trim()
    .slice(0, 2000);

  let rentalExpiresAt: Date | null = null;
  const presetDaysStr = String(raw.rentalPresetDays ?? "").trim();
  const dateStr = String(raw.rentalExpiresAt ?? "").trim();

  if (presetDaysStr && /^\d{1,3}$/.test(presetDaysStr)) {
    const days = Number.parseInt(presetDaysStr, 10);
    if (days > 0 && days <= 365) {
      rentalExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }
  } else if (dateStr) {
    const parsedDate = new Date(dateStr);
    if (Number.isNaN(parsedDate.getTime())) {
      return { ok: false, error: "تاريخ انتهاء الإيجار غير صالح." };
    }
    rentalExpiresAt = parsedDate;
  }

  return {
    ok: true,
    data: {
      fulfillmentStatus: statusStr,
      fulfillmentNote,
      rentalExpiresAt,
    },
  };
}
