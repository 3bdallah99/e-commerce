"use server";

import { randomBytes } from "node:crypto";
import { and, eq, exists, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, orderItems, orders, products } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { listProductFields } from "@/features/catalog/queries";
import { allowedFulfillmentStatuses } from "@/features/orders/status";
import { type AdminMutationState, toActionError } from "./action-result";
import { requireAdminSession } from "./auth";
import { saveProductFields } from "./product-fields";
import {
  parseNonNegativeStock,
  suggestSlug,
  validateAdminProductInput,
  validateFulfillmentInput,
  validateProductFields,
} from "./validation";

function readId(formData: FormData, name: string): string | null {
  const id = String(formData.get(name) ?? "")
    .trim()
    .toLowerCase();
  return isValidUuid(id) ? id : null;
}

/** A product that becomes featured comes after the ones already there. */
const LAST_FEATURED = sql<number>`(
  select coalesce(max(${products.featuredPosition}), -1) + 1
  from ${products} where ${products.featured}
)`;

/** Shows a change in the store and in the dashboard straight away. */
function refreshProducts() {
  revalidatePath("/", "layout");
}

function readProductForm(formData: FormData, slug: string) {
  return validateAdminProductInput({
    slug,
    name: formData.get("name"),
    description: formData.get("description"),
    serviceType: formData.get("serviceType"),
    gameTitle: formData.get("gameTitle"),
    platform: formData.get("platform"),
    deliveryLabel: formData.get("deliveryLabel"),
    rentalDuration: formData.get("rentalDuration"),
    imageUrl: formData.get("imageUrl"),
    extraImages: formData.get("extraImages"),
    bannerUrl: formData.get("bannerUrl"),
    specs: formData.get("specs"),
    warranty: formData.get("warranty"),
    deliverySteps: formData.get("deliverySteps"),
    priceSar: formData.get("priceSar"),
    stock: formData.get("stock"),
    featured: formData.get("featured"),
    active: formData.get("active"),
  });
}

async function findCategory(slug: string) {
  const [category] = await db
    .select({ hidden: categories.hidden })
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);
  return category;
}

const NO_CATEGORY = { ok: false, message: "اختر قسماً للمنتج." };

function randomSlugEnd() {
  return randomBytes(3).toString("hex");
}

export async function createProductAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  let createdId: string;
  try {
    await requireAdminSession();

    const typedSlug = String(formData.get("slug") ?? "").trim();
    const name = String(formData.get("name") ?? "");
    const parsed = readProductForm(
      formData,
      typedSlug || suggestSlug(name, randomSlugEnd()),
    );
    if (!parsed.ok) return { ok: false, message: parsed.error };

    const fields = validateProductFields(formData.get("fields"));
    if (!fields.ok) return { ok: false, message: fields.error };
    if (!(await findCategory(parsed.data.serviceType))) return NO_CATEGORY;

    createdId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({ ...parsed.data, featuredPosition: LAST_FEATURED })
        .returning({ id: products.id });
      await saveProductFields(tx, created.id, fields.data);
      return created.id;
    });
  } catch (error) {
    return toActionError(error);
  }

  refreshProducts();
  redirect(`/admin/products/${createdId}?saved=1`);
}

export async function updateProductAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();

    const productId = readId(formData, "productId");
    if (!productId) return { ok: false, message: "معرّف المنتج غير صالح." };

    const [current] = await db
      .select({
        slug: products.slug,
        archivedAt: products.archivedAt,
        featured: products.featured,
      })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!current) return { ok: false, message: "لم نعثر على هذا المنتج." };

    const typedSlug = String(formData.get("slug") ?? "").trim();
    const parsed = readProductForm(formData, typedSlug || current.slug);
    if (!parsed.ok) return { ok: false, message: parsed.error };
    if (current.archivedAt && parsed.data.active) {
      return {
        ok: false,
        message: "هذا المنتج مؤرشف. استعده من الأرشيف قبل نشره.",
      };
    }

    const fields = validateProductFields(formData.get("fields"));
    if (!fields.ok) return { ok: false, message: fields.error };
    const category = await findCategory(parsed.data.serviceType);
    if (!category) return NO_CATEGORY;

    // Orders may have come in while the page was open. Unless the admin typed
    // a new stock count, keep the one in the database.
    const { stock, ...changes } = parsed.data;
    const stockChanged =
      parseNonNegativeStock(formData.get("initialStock")) !== stock;

    await db.transaction(async (tx) => {
      await tx
        .update(products)
        .set({
          ...changes,
          ...(stockChanged && { stock }),
          ...(changes.featured &&
            !current.featured && { featuredPosition: LAST_FEATURED }),
        })
        .where(eq(products.id, productId));
      await saveProductFields(tx, productId, fields.data);
    });

    refreshProducts();
    return {
      ok: true,
      message: !parsed.data.active
        ? "تم الحفظ. المنتج مخفي عن العملاء حتى تنشره."
        : category.hidden
          ? "تم الحفظ، لكن العملاء لا يرون المنتج لأن قسمه مخفي."
          : "تم الحفظ، والتعديلات ظاهرة الآن في المتجر.",
    };
  } catch (error) {
    return toActionError(error);
  }
}

/** Copies a product with its questions into a new hidden draft. */
export async function duplicateProductAdminAction(formData: FormData) {
  await requireAdminSession();
  const productId = readId(formData, "productId");
  if (!productId) return;

  const copyId = await db.transaction(async (tx) => {
    const [source] = await tx
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!source) return null;

    const { id: _id, createdAt: _createdAt, ...values } = source;
    const [copy] = await tx
      .insert(products)
      .values({
        ...values,
        name: `${source.name.slice(0, 150)} (نسخة)`,
        slug: `${source.slug.slice(0, 80).replace(/-+$/, "")}-${randomSlugEnd()}`,
        active: false,
        featured: false,
        archivedAt: null,
      })
      .returning({ id: products.id });

    const fields = await listProductFields([productId], tx);
    await saveProductFields(
      tx,
      copy.id,
      (fields.get(productId) ?? []).map((field) => ({ ...field, id: null })),
    );
    return copy.id;
  });
  if (!copyId) return;

  refreshProducts();
  redirect(`/admin/products/${copyId}?copied=1`);
}

/** Puts a product away, or brings it back as a hidden draft. */
export async function setProductArchivedAdminAction(formData: FormData) {
  await requireAdminSession();
  const productId = readId(formData, "productId");
  if (!productId) return;

  const archive = formData.get("archived") === "true";
  await db
    .update(products)
    .set(
      archive
        ? { archivedAt: new Date(), active: false, featured: false }
        : { archivedAt: null },
    )
    .where(eq(products.id, productId));
  refreshProducts();
}

export async function setProductStockAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();
    const productId = readId(formData, "productId");
    const stock = parseNonNegativeStock(formData.get("stock"));
    if (!productId || stock === null) {
      return { ok: false, message: "اكتب عدداً صحيحاً، 0 أو أكثر." };
    }
    await db.update(products).set({ stock }).where(eq(products.id, productId));
    refreshProducts();
    return { ok: true, message: "تم الحفظ" };
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateOrderFulfillmentAdminAction(
  _prevState: AdminMutationState,
  formData: FormData,
): Promise<AdminMutationState> {
  try {
    await requireAdminSession();

    const orderId = readId(formData, "orderId");
    if (!orderId) return { ok: false, message: "معرّف الطلب غير صالح." };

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
      .select({
        status: orders.status,
        hasRental: exists(
          db
            .select({ one: sql`1` })
            .from(orderItems)
            .where(
              and(
                eq(orderItems.orderId, orders.id),
                eq(orderItems.saleKind, "rental"),
              ),
            ),
        ).mapWith(Boolean),
      })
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

    // The customer is told when the rental ends, and the store has to know it.
    if (
      order.hasRental &&
      parsed.data.fulfillmentStatus === "fulfilled" &&
      !parsed.data.rentalExpiresAt
    ) {
      return {
        ok: false,
        message: "حدد موعد انتهاء الإيجار قبل تسليم الطلب.",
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

    revalidatePath("/admin", "layout");
    revalidatePath("/account");
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);

    return {
      ok: true,
      message: "تم حفظ حالة الطلب.",
    };
  } catch (error) {
    return toActionError(error);
  }
}

export async function cancelUnpaidOrderAdminAction(formData: FormData) {
  await requireAdminSession();

  const orderId = readId(formData, "orderId");
  if (!orderId) return;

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
}
