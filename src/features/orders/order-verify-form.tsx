"use client";

import { useActionState } from "react";
import { ShieldCheckIcon } from "@/features/catalog/icons";
import { type VerifyOrderState, verifyOrderOwnershipAction } from "./actions";

const INITIAL_STATE: VerifyOrderState = {};

export function OrderVerifyForm({ orderId }: { orderId: string }) {
  const [state, formAction, isPending] = useActionState(
    verifyOrderOwnershipAction,
    INITIAL_STATE,
  );

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6 sm:py-16">
      <div className="panel panel-raised tape space-y-6 p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 -rotate-3 items-center justify-center rounded-xl border-2 border-bone/25 bg-brand text-bone shadow-[3px_3px_0_0_var(--tag)]">
            <ShieldCheckIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl text-bone sm:text-3xl">
              تأكيد هوية صاحب الطلب
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-bone/65">
              لحماية بيانات حسابك وأكوادك الرقمية، أدخل رقم الطلب وبريدك
              الإلكتروني.
            </p>
          </div>
        </div>

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="orderId" value={orderId} />

          {state.error && (
            <div
              role="alert"
              className="rounded-xl border-2 border-hot/60 bg-hot/10 px-4 py-3 text-xs font-bold text-hot"
            >
              {state.error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="orderNumber"
              className="block text-xs font-bold text-bone/85"
            >
              رقم الطلب المرجعي
            </label>
            <input
              id="orderNumber"
              name="orderNumber"
              type="text"
              dir="ltr"
              required
              placeholder="PV-20261227-XXXXXX"
              className="field min-h-12 w-full px-4 py-2.5 text-start font-mono text-base sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="verifyEmail"
              className="block text-xs font-bold text-bone/85"
            >
              البريد الإلكتروني للطلب
            </label>
            <input
              id="verifyEmail"
              name="customerEmail"
              type="email"
              dir="ltr"
              required
              placeholder="player@example.com"
              className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="btn-primary min-h-12 w-full px-6 py-3.5 text-lg"
          >
            {isPending ? "جارٍ التحقق…" : "عرض تفاصيل الطلب"}
          </button>
        </form>
      </div>
    </div>
  );
}
