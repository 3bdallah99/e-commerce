"use server";

import { randomBytes } from "node:crypto";
import { asc, eq, max } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { storePages } from "@/db/schema";
import { APPEARANCE_TAG } from "@/features/appearance/queries";
import { type AdminMutationState, toActionError } from "../action-result";
import { requireAdminSession } from "../auth";
import { isCategorySlug as isPageSlug } from "../category-validation";
import { suggestSlug } from "../validation";
import { validatePage } from "./validation";

const DUPLICATE_MESSAGE = "رابط الصفحة مستخدم في صفحة أخرى. اكتب رابطاً مختلفاً.";

function readSlug(formData: FormData): string {
  return String(formData.get("slug") ?? "")
    .trim()
    .toLowerCase();
}

function readPageForm(formData: FormData) {
  return validatePage({
    title: formData.get("title"),
    body: formData.get("body"),
    published: formData.get("published"),
  });
}

export async function createStorePageAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  let slug: string;
  try {
    await requireAdminSession();
    const parsed = readPageForm(formData);
    if (!parsed.ok) return { ok: false, message: parsed.error };

    slug =
      readSlug(formData) ||
      suggestSlug(parsed.data.title, randomBytes(2).toString("hex"), "page");
    if (!isPageSlug(slug)) {
      return {
        ok: false,
        message:
          "رابط الصفحة يتكون من أحرف إنجليزية صغيرة وأرقام وشرطات فقط، مثل about-us، وبحد أقصى 40 حرفاً. كلمة new وحدها محجوزة.",
      };
    }

    const [{ last }] = await db
      .select({ last: max(storePages.position) })
      .from(storePages);
    await db
      .insert(storePages)
      .values({ ...parsed.data, slug, position: (last ?? -1) + 1 });
  } catch (error) {
    return toActionError(error, DUPLICATE_MESSAGE);
  }

  updateTag(APPEARANCE_TAG);
  redirect(`/admin/appearance/pages/${slug}?saved=1`);
}

export async function updateStorePageAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  let published: boolean;
  try {
    await requireAdminSession();
    const parsed = readPageForm(formData);
    if (!parsed.ok) return { ok: false, message: parsed.error };

    const updated = await db
      .update(storePages)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(storePages.slug, readSlug(formData)))
      .returning({ slug: storePages.slug });
    if (updated.length === 0) {
      return { ok: false, message: "لم نعثر على هذه الصفحة." };
    }
    published = parsed.data.published;
  } catch (error) {
    return toActionError(error);
  }

  updateTag(APPEARANCE_TAG);
  return {
    ok: true,
    message: published
      ? "تم الحفظ، والصفحة ظاهرة الآن في المتجر."
      : "تم الحفظ. الصفحة مخفية عن العملاء حتى تنشرها.",
  };
}

/** Moves a page one place earlier or later in the footer. */
export async function moveStorePageAdminAction(formData: FormData) {
  await requireAdminSession();
  const slug = readSlug(formData);
  const step = formData.get("direction") === "up" ? -1 : 1;

  await db.transaction(async (tx) => {
    const order = await tx
      .select({ slug: storePages.slug })
      .from(storePages)
      .orderBy(asc(storePages.position), asc(storePages.slug))
      .for("update");
    const from = order.findIndex((page) => page.slug === slug);
    const to = from + step;
    if (from === -1 || to < 0 || to >= order.length) return;

    order.splice(to, 0, ...order.splice(from, 1));
    for (const [position, page] of order.entries()) {
      await tx
        .update(storePages)
        .set({ position })
        .where(eq(storePages.slug, page.slug));
    }
  });
  updateTag(APPEARANCE_TAG);
}

export async function deleteStorePageAdminAction(formData: FormData) {
  await requireAdminSession();
  await db.delete(storePages).where(eq(storePages.slug, readSlug(formData)));
  updateTag(APPEARANCE_TAG);
  redirect("/admin/appearance/pages");
}
