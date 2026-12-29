"use server";

import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { type AdminMutationState, toActionError } from "./action-result";
import { requireAdminSession } from "./auth";
import { referenceKey, validatePayment } from "./order-settings/validation";

export type PaymentState = AdminMutationState & {
  /** Set when another order already has the same transfer. */
  repeated?: { reference: string; orderNumber: string };
};

function readOrderId(formData: FormData): string | null {
  const id = String(formData.get("orderId") ?? "").trim();
  return isValidUuid(id) ? id : null;
}

function refreshOrder(orderId: string) {
  revalidatePath("/admin", "layout");
  revalidatePath("/account");
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
}

/**
 * Marks an order paid because an admin saw the money arrive. This is only for
 * transfers: a payment provider's payments are confirmed with the provider.
 */
export async function confirmTransferAdminAction(
  _prevState: PaymentState,
  formData: FormData,
): Promise<PaymentState> {
  try {
    const { user } = await requireAdminSession();

    const orderId = readOrderId(formData);
    if (!orderId) return { ok: false, message: "معرّف الطلب غير صالح." };

    const parsed = validatePayment({
      reference: formData.get("reference"),
      received: formData.get("received"),
    });
    if (!parsed.ok) return { ok: false, message: parsed.error };
    const { reference, key } = parsed.data;

    // The same receipt sent for a second order is a common trick, but one
    // transfer can also really pay for two orders. The admin decides, for
    // this transfer only.
    if (referenceKey(formData.get("allowRepeated")) !== key) {
      const [repeated] = await db
        .select({ orderNumber: orders.orderNumber })
        .from(orders)
        .where(and(eq(orders.paymentReferenceKey, key), ne(orders.id, orderId)))
        .limit(1);
      if (repeated) {
        return {
          ok: false,
          message: "لم يُؤكد الدفع: رقم العملية مسجّل على طلب آخر.",
          repeated: { reference, orderNumber: repeated.orderNumber },
        };
      }
    }

    // Only an order that still waits for payment. Confirming twice, or
    // together with a cancellation, changes nothing the second time.
    const confirmed = await db
      .update(orders)
      .set({
        status: "paid",
        paymentMethod: "transfer",
        paymentReference: reference,
        paymentReferenceKey: key,
        paymentConfirmedBy: user.email,
        paidAt: new Date(),
      })
      .where(and(eq(orders.id, orderId), eq(orders.status, "pending_payment")))
      .returning({ id: orders.id });

    refreshOrder(orderId);
    if (confirmed.length === 0) {
      return {
        ok: false,
        message: "لم يتغيّر شيء: هذا الطلب لم يعد بانتظار الدفع.",
      };
    }
    return { ok: true, message: "تم تأكيد الدفع. الطلب جاهز للتنفيذ." };
  } catch (error) {
    return toActionError(error);
  }
}

/**
 * Takes back a confirmation made by mistake. Refused once the customer was
 * sent anything, because what was delivered can't be taken back.
 */
export async function undoTransferAdminAction(formData: FormData) {
  await requireAdminSession();
  const orderId = readOrderId(formData);
  if (!orderId) return;

  await db
    .update(orders)
    .set({
      status: "pending_payment",
      paymentMethod: null,
      paymentReference: "",
      paymentReferenceKey: "",
      paymentConfirmedBy: null,
      paidAt: null,
    })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.status, "paid"),
        eq(orders.paymentMethod, "transfer"),
        inArray(orders.fulfillmentStatus, ["pending", "issue"]),
        eq(orders.fulfillmentNote, ""),
        isNull(orders.rentalExpiresAt),
      ),
    );
  refreshOrder(orderId);
}
