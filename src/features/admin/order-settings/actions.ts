"use server";

import { randomUUID } from "node:crypto";
import { asc, count, eq, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, deliveryMessages } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { type AdminMutationState, toActionError } from "../action-result";
import { saveSetting } from "../appearance/save-setting";
import { requireAdminSession } from "../auth";
import { MAX } from "./limits";
import {
  type ValidatedMessage,
  validateCheckoutSettings,
  validateMessage,
  validateTransfer,
} from "./validation";

export async function saveCheckoutSettingsAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  return saveSetting("checkout", () =>
    validateCheckoutSettings(
      {
        phone: formData.get("phone"),
        notes: formData.get("notes"),
        fields: formData.get("fields"),
      },
      randomUUID,
    ),
  );
}

export async function saveTransferAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  return saveSetting("transfer", () =>
    validateTransfer({
      enabled: formData.get("enabled"),
      instructions: formData.get("instructions"),
    }),
  );
}

/** The messages are offered inside every order. */
function refreshMessages() {
  revalidatePath("/admin", "layout");
}

function readMessageForm(formData: FormData) {
  return validateMessage({
    name: formData.get("name"),
    body: formData.get("body"),
    categorySlug: formData.get("categorySlug"),
    fulfillmentStatus: formData.get("fulfillmentStatus"),
  });
}

/** Null when no such message can exist. */
function readMessageId(formData: FormData, name = "id"): string | null {
  const id = String(formData.get(name) ?? "").trim();
  return isValidUuid(id) ? id : null;
}

async function categoryExists({ categorySlug }: ValidatedMessage) {
  if (!categorySlug) return true;
  const [category] = await db
    .select({ slug: categories.slug })
    .from(categories)
    .where(eq(categories.slug, categorySlug));
  return Boolean(category);
}

const NO_CATEGORY: AdminMutationState = {
  ok: false,
  message: "هذا القسم لم يعد موجوداً. حدّث الصفحة واختر قسماً آخر.",
};

export async function createMessageAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  let id: string;
  try {
    await requireAdminSession();
    const parsed = readMessageForm(formData);
    if (!parsed.ok) return { ok: false, message: parsed.error };
    if (!(await categoryExists(parsed.data))) return NO_CATEGORY;

    const [{ last, total }] = await db
      .select({ last: max(deliveryMessages.position), total: count() })
      .from(deliveryMessages);
    if (total >= MAX.messages) {
      return {
        ok: false,
        message: `الحد الأقصى ${MAX.messages} رسالة. احذف رسالة لا تستخدمها أولاً.`,
      };
    }
    const [created] = await db
      .insert(deliveryMessages)
      .values({ ...parsed.data, position: (last ?? -1) + 1 })
      .returning({ id: deliveryMessages.id });
    id = created.id;
  } catch (error) {
    return toActionError(error);
  }

  refreshMessages();
  redirect(`/admin/orders/messages/${id}?saved=1`);
}

export async function updateMessageAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();
    const id = readMessageId(formData);
    const parsed = readMessageForm(formData);
    if (!parsed.ok) return { ok: false, message: parsed.error };
    if (!(await categoryExists(parsed.data))) return NO_CATEGORY;

    const updated = id
      ? await db
          .update(deliveryMessages)
          .set(parsed.data)
          .where(eq(deliveryMessages.id, id))
          .returning({ id: deliveryMessages.id })
      : [];
    if (updated.length === 0) {
      return { ok: false, message: "لم نعثر على هذه الرسالة." };
    }
  } catch (error) {
    return toActionError(error);
  }

  refreshMessages();
  return {
    ok: true,
    message: "تم الحفظ. الرسائل المحفوظة داخل الطلبات السابقة لا تتغيّر.",
  };
}

/** Moves a message one place earlier or later in the lists. */
export async function moveMessageAdminAction(formData: FormData) {
  await requireAdminSession();
  // The buttons are shared with lists whose rows have a slug.
  const id = readMessageId(formData, "slug");
  const step = formData.get("direction") === "up" ? -1 : 1;

  await db.transaction(async (tx) => {
    const order = await tx
      .select({ id: deliveryMessages.id })
      .from(deliveryMessages)
      .orderBy(asc(deliveryMessages.position), asc(deliveryMessages.createdAt))
      .for("update");
    const from = order.findIndex((message) => message.id === id);
    const to = from + step;
    if (from === -1 || to < 0 || to >= order.length) return;

    order.splice(to, 0, ...order.splice(from, 1));
    for (const [position, message] of order.entries()) {
      await tx
        .update(deliveryMessages)
        .set({ position })
        .where(eq(deliveryMessages.id, message.id));
    }
  });
  refreshMessages();
}

export async function deleteMessageAdminAction(formData: FormData) {
  await requireAdminSession();
  const id = readMessageId(formData);
  if (id) await db.delete(deliveryMessages).where(eq(deliveryMessages.id, id));
  refreshMessages();
  redirect("/admin/orders/messages");
}
