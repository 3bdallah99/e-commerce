import type {
  CategoryColor,
  CategoryIcon,
  DefaultProductField,
  DeliveryStep,
  SaleKind,
} from "@/db/schema";
import {
  CATEGORY_COLORS,
  SALE_KIND_LABELS,
} from "@/features/catalog/categories";
import { CATEGORY_ICONS } from "@/features/catalog/category-icons";
import {
  MAX_CATEGORY_CTA,
  MAX_CATEGORY_NAME,
  MAX_CATEGORY_SLUG,
  MAX_CATEGORY_SUMMARY,
} from "./category-limits";
import {
  isSlug,
  MAX_DELIVERY_STEPS,
  parseDeliverySteps,
  validateProductFields,
} from "./validation";

export type ValidatedCategoryInput = {
  name: string;
  badge: string;
  summary: string;
  ctaLabel: string;
  icon: CategoryIcon;
  color: CategoryColor;
  saleKind: SaleKind;
  defaultFields: DefaultProductField[];
  deliverySteps: DeliveryStep[];
  hidden: boolean;
};

function isKeyOf<T extends object>(
  options: T,
  value: unknown,
): value is Extract<keyof T, string> {
  return typeof value === "string" && Object.hasOwn(options, value);
}

/** `new` is the address of the page that adds a category. */
export function isCategorySlug(value: string): boolean {
  return value.length <= MAX_CATEGORY_SLUG && isSlug(value) && value !== "new";
}

export function validateCategoryInput(raw: {
  name: unknown;
  badge: unknown;
  summary: unknown;
  ctaLabel: unknown;
  icon: unknown;
  color: unknown;
  saleKind: unknown;
  /** JSON lists. */
  fields: unknown;
  deliverySteps: unknown;
  visible: unknown;
}): { ok: true; data: ValidatedCategoryInput } | { ok: false; error: string } {
  const text = (value: unknown) =>
    typeof value === "string" ? value.trim() : "";

  const name = text(raw.name);
  if (name.length < 2 || name.length > MAX_CATEGORY_NAME) {
    return {
      ok: false,
      error: `اكتب اسم القسم، من حرفين إلى ${MAX_CATEGORY_NAME} حرفاً.`,
    };
  }

  const badge = text(raw.badge) || name;
  if (badge.length > MAX_CATEGORY_NAME) {
    return {
      ok: false,
      error: `الكلمة التي على الصور طويلة. الحد الأقصى ${MAX_CATEGORY_NAME} حرفاً.`,
    };
  }

  const summary = text(raw.summary);
  if (summary.length > MAX_CATEGORY_SUMMARY) {
    return {
      ok: false,
      error: `الوصف القصير طويل. الحد الأقصى ${MAX_CATEGORY_SUMMARY} حرفاً.`,
    };
  }

  const ctaLabel = text(raw.ctaLabel);
  if (!ctaLabel || ctaLabel.length > MAX_CATEGORY_CTA) {
    return {
      ok: false,
      error: `اكتب نص زر الشراء بما لا يزيد على ${MAX_CATEGORY_CTA} حرفاً.`,
    };
  }

  const { icon, color, saleKind } = raw;
  if (!isKeyOf(CATEGORY_ICONS, icon)) {
    return { ok: false, error: "اختر أيقونة للقسم." };
  }
  if (!isKeyOf(CATEGORY_COLORS, color)) {
    return { ok: false, error: "اختر لوناً للقسم." };
  }
  if (!isKeyOf(SALE_KIND_LABELS, saleKind)) {
    return { ok: false, error: "اختر نوع البيع." };
  }

  const fields = validateProductFields(raw.fields);
  if (!fields.ok) return fields;

  const deliverySteps = parseDeliverySteps(raw.deliverySteps);
  if (!deliverySteps) {
    return {
      ok: false,
      error: `اكتب عنوان كل خطوة استلام، بحد أقصى ${MAX_DELIVERY_STEPS} خطوات.`,
    };
  }

  return {
    ok: true,
    data: {
      name,
      badge,
      summary,
      ctaLabel,
      icon,
      color,
      saleKind,
      // Each product gets fields of its own, so an id has no meaning here.
      defaultFields: fields.data.map(({ id: _, ...field }) => field),
      deliverySteps,
      hidden: raw.visible !== "on",
    },
  };
}
