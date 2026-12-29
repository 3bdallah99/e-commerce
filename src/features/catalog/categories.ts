import type { CategoryColor, categories, SaleKind } from "@/db/schema";

export type Category = typeof categories.$inferSelect;

/** What a link to a category needs, in menus and lists. */
export type CategoryLink = Pick<Category, "slug" | "name" | "icon">;

/** Colours that stay readable with their text on every part of the store. */
export const CATEGORY_COLORS: Record<
  CategoryColor,
  { label: string; className: string }
> = {
  brand: { label: "بنفسجي", className: "bg-brand text-bone" },
  lilac: { label: "ليلكي", className: "bg-lilac text-ink" },
  bone: { label: "أبيض", className: "bg-bone text-ink" },
  tag: { label: "أصفر", className: "bg-tag text-ink" },
  ok: { label: "أخضر", className: "bg-ok text-ink" },
  hot: { label: "مرجاني", className: "bg-hot text-ink" },
};

export const SALE_KIND_LABELS: Record<
  SaleKind,
  { label: string; hint: string }
> = {
  permanent: {
    label: "ملكية دائمة",
    hint: "مثل الشحن والألعاب. يظهر للعميل «ملكية دائمة» إذا لم تكتب مدة.",
  },
  subscription: {
    label: "اشتراك بمدة",
    hint: "مثل Game Pass. اكتب المدة في كل منتج.",
  },
  rental: {
    label: "تأجير",
    hint: "تستعيده بعد المدة، لذلك تظهر لك خانة موعد الانتهاء داخل الطلب.",
  },
};

export function getCategoryHref(slug: string): string {
  return `/?service=${slug}#catalog`;
}
