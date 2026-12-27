"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { allowedFulfillmentStatuses } from "@/features/orders/status";
import { AdminForbiddenError, requireAdminSession } from "./auth";
import { saveProductFields } from "./product-fields";
import {
  parseNonNegativeStock,
  validateAdminProductInput,
  validateFulfillmentInput,
  validateProductFields,
} from "./validation";

export type AdminMutationState = {
  ok?: boolean;
  message?: string;
};

function handleGuardError(error: unknown): AdminMutationState {
  if (error instanceof AdminForbiddenError) {
    return {
      ok: false,
      message: "غير مصرّح لك بتنفيذ هذا الإجراء الإداري.",
    };
  }
  console.error("Admin action failed", error);
  return {
    ok: false,
    message:
      "حدث خطأ أثناء حفظ التعديلات. تحقق من عدم تكرار الرابط المختصر وحاول مجدداً.",
  };
}

export async function createProductAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();

    const parsed = validateAdminProductInput({
      slug: formData.get("slug"),
      name: formData.get("name"),
      description: formData.get("description"),
      serviceType: formData.get("serviceType"),
      gameTitle: formData.get("gameTitle"),
      platform: formData.get("platform"),
      deliveryLabel: formData.get("deliveryLabel"),
      rentalDuration: formData.get("rentalDuration"),
      imageUrl: formData.get("imageUrl"),
      bannerUrl: formData.get("bannerUrl"),
      priceSar: formData.get("priceSar"),
      stock: formData.get("stock"),
      featured: formData.get("featured"),
      active: formData.get("active"),
    });

    if (!parsed.ok) {
      return { ok: false, message: parsed.error };
    }

    const fields = validateProductFields(formData.get("fields"));
    if (!fields.ok) return { ok: false, message: fields.error };

    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values(parsed.data)
        .returning({ id: products.id });
      await saveProductFields(tx, created.id, fields.data);
    });

    revalidatePath("/", "layout");
    revalidatePath("/admin");
    return {
      ok: true,
      message: `تمت إضافة "${parsed.data.name}" إلى الكتالوج بنجاح.`,
    };
  } catch (error) {
    return handleGuardError(error);
  }
}

export async function updateProductAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();

    const productId = String(formData.get("productId") ?? "")
      .trim()
      .toLowerCase();
    if (!isValidUuid(productId)) {
      return { ok: false, message: "معرّف المنتج غير صالح." };
    }

    const parsed = validateAdminProductInput({
      slug: formData.get("slug"),
      name: formData.get("name"),
      description: formData.get("description"),
      serviceType: formData.get("serviceType"),
      gameTitle: formData.get("gameTitle"),
      platform: formData.get("platform"),
      deliveryLabel: formData.get("deliveryLabel"),
      rentalDuration: formData.get("rentalDuration"),
      imageUrl: formData.get("imageUrl"),
      bannerUrl: formData.get("bannerUrl"),
      priceSar: formData.get("priceSar"),
      stock: formData.get("stock"),
      featured: formData.get("featured"),
      active: formData.get("active"),
    });

    if (!parsed.ok) {
      return { ok: false, message: parsed.error };
    }

    const fields = validateProductFields(formData.get("fields"));
    if (!fields.ok) return { ok: false, message: fields.error };

    const found = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(products)
        .set(parsed.data)
        .where(eq(products.id, productId))
        .returning({ id: products.id });
      if (!updated) return false;
      await saveProductFields(tx, updated.id, fields.data);
      return true;
    });
    if (!found) return { ok: false, message: "لم نعثر على هذا المنتج." };

    revalidatePath("/", "layout");
    revalidatePath(`/products/${parsed.data.slug}`);
    revalidatePath("/admin");
    return {
      ok: true,
      message: "تم حفظ تعديلات المنتج بنجاح.",
    };
  } catch (error) {
    return handleGuardError(error);
  }
}

export async function quickAdjustProductAdminAction(formData: FormData) {
  await requireAdminSession();

  const productId = String(formData.get("productId") ?? "")
    .trim()
    .toLowerCase();
  if (!isValidUuid(productId)) return;

  const mode = String(formData.get("mode") ?? "").trim();

  if (mode === "set-stock") {
    const stock = parseNonNegativeStock(formData.get("stock"));
    if (stock === null) return;
    await db.update(products).set({ stock }).where(eq(products.id, productId));
  } else if (mode === "toggle-active") {
    await db
      .update(products)
      .set({ active: sql`not ${products.active}` })
      .where(eq(products.id, productId));
  } else if (mode === "toggle-featured") {
    await db
      .update(products)
      .set({ featured: sql`not ${products.featured}` })
      .where(eq(products.id, productId));
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin");
}

export async function updateOrderFulfillmentAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();

    const orderId = String(formData.get("orderId") ?? "")
      .trim()
      .toLowerCase();
    if (!isValidUuid(orderId)) {
      return { ok: false, message: "معرّف الطلب غير صالح." };
    }

    const parsed = validateFulfillmentInput({
      fulfillmentStatus: formData.get("fulfillmentStatus"),
      fulfillmentNote: formData.get("fulfillmentNote"),
      rentalExpiresAt: formData.get("rentalExpiresAt"),
      rentalPresetDays: formData.get("rentalPresetDays"),
    });

    if (!parsed.ok) {
      return { ok: false, message: parsed.error };
    }

    const [order] = await db
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!order) return { ok: false, message: "لم نعثر على هذا الطلب." };

    const allowed = allowedFulfillmentStatuses(order.status);
    if (allowed.length === 0) {
      return { ok: false, message: "لا يمكن تعديل طلب ملغي." };
    }
    if (!allowed.includes(parsed.data.fulfillmentStatus)) {
      return {
        ok: false,
        message: "لا يمكن تنفيذ الطلب أو تسليمه قبل تأكيد الدفع.",
      };
    }
    if (order.status !== "paid" && parsed.data.rentalExpiresAt) {
      return {
        ok: false,
        message: "لا يمكن بدء مدة التأجير قبل تأكيد الدفع.",
      };
    }

    const fulfilledAt =
      parsed.data.fulfillmentStatus === "fulfilled" ? new Date() : null;

    // Matching the status again stops a change made since we read it above.
    const updated = await db
      .update(orders)
      .set({
        fulfillmentStatus: parsed.data.fulfillmentStatus,
        fulfillmentNote: parsed.data.fulfillmentNote,
        rentalExpiresAt: parsed.data.rentalExpiresAt,
        fulfilledAt,
      })
      .where(and(eq(orders.id, orderId), eq(orders.status, order.status)))
      .returning({ id: orders.id });
    if (updated.length === 0) {
      return {
        ok: false,
        message: "تغيّرت حالة الطلب أثناء الحفظ. حدّث الصفحة وحاول مجدداً.",
      };
    }

    revalidatePath("/admin");
    revalidatePath("/account");
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);

    return {
      ok: true,
      message: "تم تحديث حالة الشحن / التسليم الرقمي للطلب بنجاح.",
    };
  } catch (error) {
    return handleGuardError(error);
  }
}

export async function cancelUnpaidOrderAdminAction(formData: FormData) {
  await requireAdminSession();

  const orderId = String(formData.get("orderId") ?? "")
    .trim()
    .toLowerCase();
  if (!isValidUuid(orderId)) return;

  await db.transaction(async (tx) => {
    const [cancelled] = await tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending_payment")))
      .returning({ id: orders.id });

    if (!cancelled) return;

    const lines = await tx
      .select({
        productId: orderItems.productId,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    const sortedLines = [...lines].sort((a, b) =>
      a.productId.localeCompare(b.productId),
    );

    for (const line of sortedLines) {
      await tx
        .update(products)
        .set({ stock: sql`${products.stock} + ${line.quantity}` })
        .where(eq(products.id, line.productId));
    }
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/account");
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
}
