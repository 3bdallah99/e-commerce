"use client";

import { useActionState } from "react";
import { SearchIcon, ShieldCheckIcon } from "@/features/catalog/icons";
import { type LookupOrderState, lookupOrderByNumberAction } from "./actions";

const INITIAL_STATE: LookupOrderState = {};

export function OrderLookupForm() {
  const [state, formAction, isPending] = useActionState(
    lookupOrderByNumberAction,
    INITIAL_STATE,
  );

  return (
    <section className="panel panel-raised tape space-y-5 p-6 sm:p-7">
      <div className="flex items-start gap-3.5">
        <div className="flex h-12 w-12 shrink-0 -rotate-3 items-center justify-center rounded-xl border-2 border-bone/25 bg-brand text-bone shadow-[3px_3px_0_0_var(--tag)]">
          <SearchIcon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-display text-2xl text-bone sm:text-3xl">
            ابحث عن طلبك برقم المرجع
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-bone/65">
            أدخل رقم الطلب المرجعي وبريدك الإلكتروني لعرض حالة الشحن أو الأكواد
            أو تفاصيل الحساب المستأجر.
          </p>
        </div>
      </div>

      <form action={formAction} className="space-y-4" noValidate>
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
            htmlFor="lookupOrderNumber"
            className="block text-xs font-bold text-bone/85"
          >
            رقم الطلب المرجعي <span className="text-hot">*</span>
          </label>
          <input
            id="lookupOrderNumber"
            name="orderNumber"
            type="text"
            dir="ltr"
            required
            autoComplete="off"
            defaultValue={state.values?.orderNumber ?? ""}
            placeholder="PV-20261227-XXXXXX"
            className="field min-h-12 w-full px-4 py-2.5 text-start font-mono text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="lookupCustomerEmail"
            className="block text-xs font-bold text-bone/85"
          >
            البريد الإلكتروني للطلب <span className="text-hot">*</span>
          </label>
          <input
            id="lookupCustomerEmail"
            name="customerEmail"
            type="email"
            dir="ltr"
            required
            autoComplete="email"
            defaultValue={state.values?.customerEmail ?? ""}
            placeholder="player@example.com"
            className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn-primary min-h-12 w-full px-6 py-3.5 text-lg"
        >
          <span>{isPending ? "جارٍ البحث عن الطلب…" : "عرض تفاصيل الطلب"}</span>
        </button>

        <p className="flex items-center gap-2 pt-1 text-xs text-bone/60">
          <ShieldCheckIcon className="h-4 w-4 shrink-0 text-ok" />
          <span>
            نحمي تفاصيل طلباتك الرقمية بالتحقق المزدوج من رقم المرجع والبريد
            الإلكتروني.
          </span>
        </p>
      </form>
    </section>
  );
}
