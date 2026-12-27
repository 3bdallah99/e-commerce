"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import { products } from "@/db/schema";
import {
  CART_COOKIE_NAME,
  type CartEntry,
  countCartUnits,
  isValidUuid,
  MAX_QTY_PER_ITEM,
  parseCartCookie,
  removeCartEntry,
  serializeCartCookie,
  setCartEntryQuantity,
  upsertCartEntry,
} from "./cart-cookie";

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

async function writeCartCookie(entries: readonly CartEntry[]) {
  const cookieStore = await cookies();
  if (entries.length === 0) {
    cookieStore.delete(CART_COOKIE_NAME);
    return;
  }

  cookieStore.set(CART_COOKIE_NAME, serializeCartCookie(entries), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
}

export type AddToCartResult = {
  ok: boolean;
  message: string;
  totalUnits?: number;
};

export async function addToCart(
  productId: string,
  requestedQuantity: number,
): Promise<AddToCartResult> {
  const cleanId = productId.trim().toLowerCase();
  if (!isValidUuid(cleanId)) {
    return { ok: false, message: "معرّف العرض غير صالح." };
  }

  if (
    !Number.isSafeInteger(requestedQuantity) ||
    requestedQuantity < 1 ||
    requestedQuantity > MAX_QTY_PER_ITEM
  ) {
    return { ok: false, message: "الكمية المطلوبة غير صالحة." };
  }

  const [product] = await db
    .select({ id: products.id, stock: products.stock })
    .from(products)
    .where(and(eq(products.id, cleanId), eq(products.active, true)))
    .limit(1);

  if (!product || product.stock <= 0) {
    return { ok: false, message: "نفدت كمية هذا العرض حالياً." };
  }

  const cookieStore = await cookies();
  const current = parseCartCookie(cookieStore.get(CART_COOKIE_NAME)?.value);
  const updated = upsertCartEntry(
    current,
    cleanId,
    requestedQuantity,
    product.stock,
  );

  await writeCartCookie(updated);
  revalidatePath("/", "layout");

  return {
    ok: true,
    message: "تمت إضافة الباقة إلى السلة بنجاح",
    totalUnits: countCartUnits(updated),
  };
}

export async function updateCartLineQuantityAction(formData: FormData) {
  const rawId = String(formData.get("productId") ?? "")
    .trim()
    .toLowerCase();
  const rawQty = Number(formData.get("quantity"));

  if (!isValidUuid(rawId) || !Number.isSafeInteger(rawQty)) return;

  const cookieStore = await cookies();
  const current = parseCartCookie(cookieStore.get(CART_COOKIE_NAME)?.value);

  if (rawQty <= 0) {
    await writeCartCookie(removeCartEntry(current, rawId));
    revalidatePath("/", "layout");
    return;
  }

  const [product] = await db
    .select({ stock: products.stock })
    .from(products)
    .where(and(eq(products.id, rawId), eq(products.active, true)))
    .limit(1);

  const updated = setCartEntryQuantity(
    current,
    rawId,
    rawQty,
    product?.stock ?? 0,
  );
  await writeCartCookie(updated);
  revalidatePath("/", "layout");
}

export async function removeCartLineAction(formData: FormData) {
  const rawId = String(formData.get("productId") ?? "")
    .trim()
    .toLowerCase();
  if (!isValidUuid(rawId)) return;

  const cookieStore = await cookies();
  const current = parseCartCookie(cookieStore.get(CART_COOKIE_NAME)?.value);
  await writeCartCookie(removeCartEntry(current, rawId));
  revalidatePath("/", "layout");
}

export async function clearCartAction() {
  await writeCartCookie([]);
  revalidatePath("/", "layout");
}
