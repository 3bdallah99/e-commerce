import type { DeliveryStep, ProductSpec } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import type { ProductField } from "@/features/catalog/field-answers";
import { MAX_PRODUCT_IMAGES } from "@/features/catalog/product-images";
import { findBlanks } from "@/features/orders/delivery-message";
import {
  type FulfillmentStatusKey,
  isFulfillmentStatus,
} from "@/features/orders/status";
import { MAX } from "./order-settings/limits";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** True for the English part of a link, such as `gift-cards`. */
export function isSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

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
  /** A category's slug. Only the database knows whether it exists. */
  serviceType: string;
  gameTitle: string;
  platform: string;
  deliveryLabel: string;
  rentalDuration: string | null;
  imageUrl: string | null;
  extraImages: string[];
  bannerUrl: string | null;
  specs: ProductSpec[];
  warranty: string;
  deliverySteps: DeliveryStep[];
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

export const MAX_DESCRIPTION_LENGTH = 10_000;
export const MAX_SPECS = 20;
export const MAX_DELIVERY_STEPS = 6;
const MAX_SHORT_TEXT = 100;
const MAX_LONG_TEXT = 300;

function parseJsonList(raw: unknown): unknown[] | null {
  try {
    const list: unknown = JSON.parse(String(raw));
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}

/**
 * Reads rows of two texts, such as a fact's name and value, sent as JSON. Rows
 * left completely empty are dropped. Null when anything else is wrong.
 */
function parseTextPairs<First extends string, Second extends string>(
  raw: unknown,
  first: { key: First; max: number },
  second: { key: Second; max: number; optional?: boolean },
  maxRows: number,
): Record<First | Second, string>[] | null {
  const list = parseJsonList(raw);
  if (!list) return null;

  const rows: Record<First | Second, string>[] = [];
  for (const item of list) {
    const values = (item ?? {}) as Record<string, unknown>;
    const a = values[first.key];
    const b = values[second.key];
    if (typeof a !== "string" || typeof b !== "string") return null;
    const [one, two] = [a.trim(), b.trim()];
    if (!one && !two) continue;
    if (!one || (!two && !second.optional)) return null;
    if (one.length > first.max || two.length > second.max) return null;
    rows.push({ [first.key]: one, [second.key]: two } as Record<
      First | Second,
      string
    >);
  }
  return rows.length <= maxRows ? rows : null;
}

/** Reads delivery steps sent as JSON. Null when they are not valid. */
export function parseDeliverySteps(raw: unknown): DeliveryStep[] | null {
  return parseTextPairs(
    raw,
    { key: "title", max: MAX_SHORT_TEXT },
    { key: "detail", max: MAX_LONG_TEXT, optional: true },
    MAX_DELIVERY_STEPS,
  );
}

/**
 * Suggests the English part of a link from the English words in
 * its name. The random end keeps two similar names apart.
 */
export function suggestSlug(
  name: string,
  random: string,
  fallback = "product",
): string {
  const words = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${/[a-z]/.test(words) ? words : fallback}-${random}`;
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
  /** JSON lists; left out means empty. */
  extraImages?: unknown;
  specs?: unknown;
  deliverySteps?: unknown;
  warranty?: unknown;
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
  // Forms send line breaks as "\r\n", but a text box counts each as one.
  const description = String(raw.description ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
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

  if (!slug || slug.length > 90 || !isSlug(slug)) {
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

  if (!isSlug(rawService)) {
    return { ok: false, error: "اختر قسماً للمنتج." };
  }

  // Not every product has a platform or a delivery time, so both can be empty.
  if (platform.length > 80) {
    return { ok: false, error: "اسم المنصة طويل. الحد الأقصى 80 حرفاً." };
  }

  if (deliveryLabel.length > 100) {
    return {
      ok: false,
      error: "وصف سرعة التسليم طويل. الحد الأقصى 100 حرف.",
    };
  }

  // Refused instead of cut short, so no text is lost without notice.
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      error: `الوصف طويل. الحد الأقصى ${MAX_DESCRIPTION_LENGTH} حرف.`,
    };
  }

  const warranty = String(raw.warranty ?? "").trim();
  if (warranty.length > MAX_SHORT_TEXT) {
    return {
      ok: false,
      error: `نص الضمان طويل. الحد الأقصى ${MAX_SHORT_TEXT} حرف.`,
    };
  }

  const specs = parseTextPairs(
    raw.specs ?? "[]",
    { key: "label", max: MAX_SHORT_TEXT },
    { key: "value", max: MAX_LONG_TEXT },
    MAX_SPECS,
  );
  if (!specs) {
    return {
      ok: false,
      error: `اكتب اسم كل معلومة وقيمتها، بحد أقصى ${MAX_SPECS} معلومة.`,
    };
  }

  const deliverySteps = parseDeliverySteps(raw.deliverySteps ?? "[]");
  if (!deliverySteps) {
    return {
      ok: false,
      error: `اكتب عنوان كل خطوة استلام، بحد أقصى ${MAX_DELIVERY_STEPS} خطوات.`,
    };
  }

  const extraImages = parseJsonList(raw.extraImages ?? "[]");
  if (
    !extraImages ||
    extraImages.length > MAX_PRODUCT_IMAGES - 1 ||
    !extraImages.every(
      (path): path is string =>
        typeof path === "string" && isSafePublicAssetPath(path),
    )
  ) {
    return {
      ok: false,
      error: `صور المنتج غير صالحة. الحد الأقصى ${MAX_PRODUCT_IMAGES} صور.`,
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
      error: "تعذّر حفظ إحدى الصور. احذفها وارفعها مرة أخرى.",
    };
  }

  const toBool = (val: unknown) =>
    val === true || val === "true" || val === "on" || val === "1";

  return {
    ok: true,
    data: {
      slug,
      name,
      description,
      serviceType: rawService,
      gameTitle: gameTitle.slice(0, 80),
      platform,
      deliveryLabel,
      rentalDuration: rentalDurationRaw ? rentalDurationRaw.slice(0, 60) : null,
      imageUrl: imageUrlRaw || null,
      extraImages,
      bannerUrl: bannerUrlRaw || null,
      specs,
      warranty,
      deliverySteps,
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
  date: true,
  checkbox: true,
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
  const list = parseJsonList(raw ?? "");
  if (!list || list.length > MAX_PRODUCT_FIELDS) {
    return {
      ok: false,
      error: `أسئلة العميل غير صالحة. الحد الأقصى ${MAX_PRODUCT_FIELDS} أسئلة.`,
    };
  }

  const data: ValidatedProductField[] = [];
  for (const [index, item] of list.entries()) {
    const { id, label, helpText, type, required, options } = (item ??
      {}) as Record<string, unknown>;
    const name = typeof label === "string" ? label.trim() : "";
    if (!name || name.length > MAX_LABEL_LENGTH) {
      return {
        ok: false,
        error: `اكتب نص الحقل ${index + 1} بما لا يزيد على ${MAX_LABEL_LENGTH} حرف.`,
      };
    }
    const help = typeof helpText === "string" ? helpText.trim() : "";
    if (help.length > MAX_LONG_TEXT) {
      return {
        ok: false,
        error: `نص المساعدة للحقل ${index + 1} طويل. الحد الأقصى ${MAX_LONG_TEXT} حرف.`,
      };
    }
    if (!isFieldType(type)) {
      return { ok: false, error: `نوع إجابة الحقل ${index + 1} غير صالح.` };
    }

    let choices: string[] = [];
    if (type === "select") {
      if (
        !Array.isArray(options) ||
        options.some((option) => typeof option !== "string")
      ) {
        return {
          ok: false,
          error: `أضف من اختيارين إلى ${MAX_OPTIONS} اختياراً للحقل ${index + 1}.`,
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
          error: `أضف من اختيارين إلى ${MAX_OPTIONS} اختياراً للحقل ${index + 1}.`,
        };
      }
    }

    data.push({
      id: typeof id === "string" && isValidUuid(id) ? id : null,
      label: name,
      helpText: help,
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

  // Forms send line breaks as "\r\n", but a text box counts each as one.
  const fulfillmentNote = String(raw.fulfillmentNote ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
  // Cutting it short could cut a code the customer paid for.
  if (fulfillmentNote.length > MAX.note) {
    return {
      ok: false,
      error: `رسالة العميل طويلة. الحد الأقصى ${MAX.note} حرف.`,
    };
  }
  const [blank] = findBlanks(fulfillmentNote);
  if (blank) {
    return {
      ok: false,
      error: `لم يُحفظ شيء: اكتب ${blank} مكان {${blank}} في رسالة العميل.`,
    };
  }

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
