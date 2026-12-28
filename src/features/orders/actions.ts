"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { TOO_MANY_ATTEMPTS } from "@/lib/rate-limit";
import {
  addOrderTokenToMap,
  deriveVerifiedOrderProof,
  ORDER_TOKENS_COOKIE,
  parseOrderTokensCookie,
  validateOrderLookupInput,
} from "./access";
import { allowOrderLookup, refundOrderLookup } from "./lookup-limit";

export type VerifyOrderState = {
  error?: string;
};

export type LookupOrderState = {
  error?: string;
  values?: {
    orderNumber?: string;
    customerEmail?: string;
  };
};

const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

async function persistVerifiedOrderCookie(
  orderId: string,
  accessTokenHash: string,
) {
  const proof = deriveVerifiedOrderProof(orderId, accessTokenHash);
  const cookieStore = await cookies();
  const existing = parseOrderTokensCookie(
    cookieStore.get(ORDER_TOKENS_COOKIE)?.value,
  );
  const updated = addOrderTokenToMap(existing, orderId, proof);

  cookieStore.set(ORDER_TOKENS_COOKIE, JSON.stringify(updated), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
}

export async function verifyOrderOwnershipAction(
  _prevState: VerifyOrderState,
  formData: FormData,
): Promise<VerifyOrderState> {
  const orderId = String(formData.get("orderId") ?? "")
    .trim()
    .toLowerCase();
  const validated = validateOrderLookupInput(
    formData.get("orderNumber"),
    formData.get("customerEmail"),
  );

  if (!isValidUuid(orderId) || !validated.ok) {
    return {
      error: validated.ok
        ? "يرجى إدخال رقم الطلب والبريد الإلكتروني المستخدم عند الشراء."
        : validated.error,
    };
  }
  if (!(await allowOrderLookup(validated))) return { error: TOO_MANY_ATTEMPTS };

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
    orderRow.customerEmail.toLowerCase() !== validated.customerEmail ||
    orderRow.orderNumber.toUpperCase() !== validated.orderNumber
  ) {
    return {
      error:
        "لم تتطابق البيانات مع هذا الطلب. تأكد من رقم الطلب والبريد الإلكتروني.",
    };
  }

  await refundOrderLookup(validated);
  await persistVerifiedOrderCookie(orderRow.id, orderRow.accessTokenHash);
  revalidatePath(`/orders/${orderRow.id}`);
  return {};
}

export async function lookupOrderByNumberAction(
  _prevState: LookupOrderState,
  formData: FormData,
): Promise<LookupOrderState> {
  const rawOrderNumber = String(formData.get("orderNumber") ?? "").trim();
  const rawEmail = String(formData.get("customerEmail") ?? "").trim();

  const validated = validateOrderLookupInput(rawOrderNumber, rawEmail);
  if (!validated.ok) {
    return {
      error: validated.error,
      values: {
        orderNumber: rawOrderNumber,
        customerEmail: rawEmail,
      },
    };
  }
  if (!(await allowOrderLookup(validated))) {
    return {
      error: TOO_MANY_ATTEMPTS,
      values: { orderNumber: rawOrderNumber, customerEmail: rawEmail },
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
    .where(eq(orders.orderNumber, validated.orderNumber))
    .limit(1);

  if (
    !orderRow ||
    orderRow.customerEmail.toLowerCase() !== validated.customerEmail
  ) {
    return {
      error:
        "لم نعثر على طلب يطابق رقم الطلب والبريد الإلكتروني المدخلين. تحقق من البيانات وحاول مجدداً.",
      values: {
        orderNumber: validated.orderNumber,
        customerEmail: validated.customerEmail,
      },
    };
  }

  await refundOrderLookup(validated);
  await persistVerifiedOrderCookie(orderRow.id, orderRow.accessTokenHash);
  redirect(`/orders/${orderRow.id}`);
}
