"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import {
  addOrderTokenToMap,
  deriveVerifiedOrderProof,
  ORDER_TOKENS_COOKIE,
  parseOrderTokensCookie,
} from "./access";

export type VerifyOrderState = {
  error?: string;
};

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

export async function verifyOrderOwnershipAction(
  _prevState: VerifyOrderState,
  formData: FormData,
): Promise<VerifyOrderState> {
  const orderId = String(formData.get("orderId") ?? "")
    .trim()
    .toLowerCase();
  const submittedEmail = String(formData.get("customerEmail") ?? "")
    .trim()
    .toLowerCase();
  const submittedOrderNumber = String(formData.get("orderNumber") ?? "")
    .trim()
    .toUpperCase();

  if (!isValidUuid(orderId) || !submittedEmail || !submittedOrderNumber) {
    return {
      error: "يرجى إدخال رقم الطلب والبريد الإلكتروني المستخدم عند الشراء.",
    };
  }

  const [orderRow] = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      customerEmail: orders.customerEmail,
      accessTokenHash: orders.accessTokenHash,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (
    !orderRow ||
    orderRow.customerEmail.toLowerCase() !== submittedEmail ||
    orderRow.orderNumber.toUpperCase() !== submittedOrderNumber
  ) {
    return {
      error:
        "لم تتطابق البيانات مع هذا الطلب. تأكد من رقم الطلب والبريد الإلكتروني.",
    };
  }

  const proof = deriveVerifiedOrderProof(orderRow.id, orderRow.accessTokenHash);
  const cookieStore = await cookies();
  const existing = parseOrderTokensCookie(
    cookieStore.get(ORDER_TOKENS_COOKIE)?.value,
  );
  const updated = addOrderTokenToMap(existing, orderRow.id, proof);

  cookieStore.set(ORDER_TOKENS_COOKIE, JSON.stringify(updated), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });

  revalidatePath(`/orders/${orderRow.id}`);
  return {};
}
