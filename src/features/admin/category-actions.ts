"use server";

import { randomBytes } from "node:crypto";
import { and, asc, eq, max, notExists, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { type AdminMutationState, toActionError } from "./action-result";
import { requireAdminSession } from "./auth";
import { isCategorySlug, validateCategoryInput } from "./category-validation";
import { suggestSlug } from "./validation";

const DUPLICATE_MESSAGE = "رابط القسم مستخدم في قسم آخر. اكتب رابطاً مختلفاً.";

/** Categories are in the menus of every page. */
function refreshCategories() {
  revalidatePath("/", "layout");
}

function readSlug(formData: FormData): string {
  return String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
}

function readCategoryForm(formData: FormData) {
  return validateCategoryInput({
    name: formData.get("name"),
    badge: formData.get("badge"),
    summary: formData.get("summary"),
    ctaLabel: formData.get("ctaLabel"),
    icon: formData.get("icon"),
    color: formData.get("color"),
    saleKind: formData.get("saleKind"),
    fields: formData.get("fields"),
    deliverySteps: formData.get("deliverySteps"),
    visible: formData.get("visible"),
  });
}

export async function createCategoryAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  let slug: string;
  try {
    await requireAdminSession();

    const parsed = readCategoryForm(formData);
    if (!parsed.ok) return { ok: false, message: parsed.error };

    slug =
      readSlug(formData) ||
      suggestSlug(parsed.data.name, randomBytes(2).toString("hex"), "category");
    if (!isCategorySlug(slug)) {
      return {
        ok: false,
        message:
          "رابط القسم يتكون من أحرف إنجليزية صغيرة وأرقام وشرطات فقط، مثل gift-cards. كلمة new وحدها محجوزة.",
      };
    }

    const [{ last }] = await db
      .select({ last: max(categories.position) })
      .from(categories);
    await db
      .insert(categories)
      .values({ ...parsed.data, slug, position: (last ?? -1) + 1 });
  } catch (error) {
    return toActionError(error, DUPLICATE_MESSAGE);
  }

  refreshCategories();
  redirect(`/admin/categories/${slug}?saved=1`);
}

export async function updateCategoryAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();

    const parsed = readCategoryForm(formData);
    if (!parsed.ok) return { ok: false, message: parsed.error };

    const updated = await db
      .update(categories)
      .set(parsed.data)
      .where(eq(categories.slug, readSlug(formData)))
      .returning({ slug: categories.slug });
    if (updated.length === 0) {
      return { ok: false, message: "لم نعثر على هذا القسم." };
    }

    refreshCategories();
    return {
      ok: true,
      message: parsed.data.hidden
        ? "تم الحفظ. القسم ومنتجاته مخفية عن العملاء."
        : "تم الحفظ، والتعديلات ظاهرة الآن في المتجر.",
    };
  } catch (error) {
    return toActionError(error, DUPLICATE_MESSAGE);
  }
}

/** Moves a category one place earlier or later in the store. */
export async function moveCategoryAdminAction(formData: FormData) {
  await requireAdminSession();
  const slug = readSlug(formData);
  const step = formData.get("direction") === "up" ? -1 : 1;

  await db.transaction(async (tx) => {
    const order = await tx
      .select({ slug: categories.slug })
      .from(categories)
      .orderBy(asc(categories.position), asc(categories.slug))
      .for("update");
    const from = order.findIndex((category) => category.slug === slug);
    const to = from + step;
    if (from === -1 || to < 0 || to >= order.length) return;

    order.splice(to, 0, ...order.splice(from, 1));
    for (const [position, category] of order.entries()) {
      await tx
        .update(categories)
        .set({ position })
        .where(eq(categories.slug, category.slug));
    }
  });
  refreshCategories();
}

/** Hiding a category also takes its products off sale. */
export async function setCategoryHiddenAdminAction(formData: FormData) {
  await requireAdminSession();
  await db
    .update(categories)
    .set({ hidden: formData.get("hidden") === "true" })
    .where(eq(categories.slug, readSlug(formData)));
  refreshCategories();
}

/** Deletes an empty category. One with products can only be hidden. */
export async function deleteCategoryAdminAction(formData: FormData) {
  await requireAdminSession();
  const deleted = await db
    .delete(categories)
    .where(
      and(
        eq(categories.slug, readSlug(formData)),
        notExists(
          db
            .select({ one: sql`1` })
            .from(products)
            .where(eq(products.serviceType, readSlug(formData))),
        ),
      ),
    )
    .returning({ slug: categories.slug });

  refreshCategories();
  if (deleted.length > 0) redirect("/admin/categories");
}
