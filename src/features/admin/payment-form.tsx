"use client";

import { useActionState, useId } from "react";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import { CheckboxField } from "./editor-form";
import { MAX } from "./order-settings/limits";
import {
  confirmTransferAdminAction,
  type PaymentState,
} from "./payment-actions";

const INITIAL_STATE: PaymentState = {};

/** For an order that waits for a transfer the admin can see in the bank. */
export function PaymentForm({
  orderId,
  formattedTotal,
  formattedBase,
}: {
  orderId: string;
  /** The amount saved on the order, in its own currency. */
  formattedTotal: string;
  /** The same in SAR. Null when the order is in SAR. */
  formattedBase: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    confirmTransferAdminAction,
    INITIAL_STATE,
  );
  const id = useId();

  return (
    <form
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      className="adm-card space-y-4 border-tag/40 p-5"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <h2 className="font-bold">تأكيد الدفع</h2>
        <p className="adm-hint mt-1">
          افتح حسابك البنكي أو محفظتك وتأكد من وصول المبلغ. لا تعتمد على صورة
          الإيصال وحدها.
        </p>
      </div>

      {state.message && !state.ok && (
        <p
          role="alert"
          className="rounded-lg border border-hot/60 bg-hot/10 px-3.5 py-2 text-sm font-semibold text-hot"
        >
          {state.message}{" "}
          {state.repeated && (
            <bdi dir="ltr">({state.repeated.orderNumber})</bdi>
          )}
        </p>
      )}

      <div>
        <label htmlFor={`${id}-reference`} className="adm-label">
          رقم العملية أو اسم صاحب التحويل <span className="text-hot">*</span>
        </label>
        <input
          id={`${id}-reference`}
          name="reference"
          required
          dir="auto"
          autoComplete="off"
          maxLength={MAX.reference}
          className="adm-input"
        />
      </div>

      <CheckboxField
        name="received"
        required
        label={`وصلني المبلغ كاملاً: ${formattedTotal}${formattedBase ? ` أو ${formattedBase}` : ""}`}
      />
      {state.repeated && (
        // Holds the transfer it is about, so another number asks again.
        <CheckboxField
          key={state.repeated.reference}
          name="allowRepeated"
          value={state.repeated.reference}
          label="هذا التحويل يدفع ثمن الطلبين معاً، وراجعت المبلغ"
        />
      )}

      <button type="submit" disabled={isPending} className="adm-btn-primary">
        {isPending ? "جارٍ التأكيد…" : "تأكيد استلام المبلغ"}
      </button>
    </form>
  );
}
