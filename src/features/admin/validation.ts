import { isServiceType, type ServiceType } from "@/features/catalog/categories";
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
    (imageUrlRaw && !imageUrlRaw.startsWith("/")) ||
    (bannerUrlRaw && !bannerUrlRaw.startsWith("/"))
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

export type ValidatedFulfillmentInput = {
  fulfillmentStatus: FulfillmentStatusKey;
  playerAccountId: string;
  fulfillmentNote: string;
  rentalExpiresAt: Date | null;
};

export function validateFulfillmentInput(raw: {
  fulfillmentStatus: unknown;
  playerAccountId: unknown;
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

  const playerAccountId = String(raw.playerAccountId ?? "")
    .trim()
    .slice(0, 140);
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
      playerAccountId,
      fulfillmentNote,
      rentalExpiresAt,
    },
  };
}
