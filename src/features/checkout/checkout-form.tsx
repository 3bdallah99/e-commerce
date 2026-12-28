"use client";

import { useActionState, useEffect, useRef } from "react";
import { BidiText } from "@/features/catalog/bidi-text";
import type { ProductField } from "@/features/catalog/field-answers";
import { FieldControl } from "@/features/catalog/field-control";
import { BoltIcon, ShieldCheckIcon } from "@/features/catalog/icons";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import { type CheckoutActionState, placeOrderAction } from "./actions";

const INITIAL_STATE: CheckoutActionState = {};

export type CheckoutLine = {
  productId: string;
  name: string;
  fields: ProductField[];
};

export function CheckoutForm({
  lines,
  formattedTotal,
  defaultCustomerName = "",
  defaultCustomerEmail = "",
}: {
  /** The products in the cart that ask the customer for something. */
  lines: CheckoutLine[];
  formattedTotal: string;
  defaultCustomerName?: string;
  defaultCustomerEmail?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    placeOrderAction,
    INITIAL_STATE,
  );

  // Take the customer to the first problem, which may be off screen on a phone.
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.formError) return;
    formRef.current
      ?.querySelector<HTMLElement>("[aria-invalid='true']")
      ?.focus();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      className="space-y-6"
      noValidate
    >
      {state.formError && (
        <div
          role="alert"
          className="rounded-xl border-2 border-hot/60 bg-hot/10 px-4 py-3.5 text-sm font-bold text-hot"
        >
          {state.formError}
        </div>
      )}

      {/* Section 1: Customer Contact & Delivery Email */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="stamp bg-brand px-2.5 text-base text-bone">1</span>
            <h2 className="font-display text-xl text-bone sm:text-2xl">
              بيانات الاستلام والتواصل
            </h2>
          </div>
          <p className="mt-1.5 text-xs text-bone/60">
            تظهر الأكواد وبيانات الحسابات المستأجرة في صفحة طلبك. نستخدم بريدك
            الإلكتروني للتحقق من أن الطلب لك.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="customerName"
              className="block text-xs font-bold text-bone/85"
            >
              الاسم الكامل <span className="text-hot">*</span>
            </label>
            <input
              id="customerName"
              name="customerName"
              aria-invalid={Boolean(state.fieldErrors?.customerName)}
              type="text"
              required
              autoComplete="name"
              defaultValue={state.values?.customerName ?? defaultCustomerName}
              placeholder="مثال: عبد الله محمد"
              className="field min-h-12 w-full px-4 py-2.5 text-base sm:text-sm"
            />
            {state.fieldErrors?.customerName && (
              <p className="text-xs font-bold text-hot">
                {state.fieldErrors.customerName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="customerEmail"
              className="block text-xs font-bold text-bone/85"
            >
              البريد الإلكتروني <span className="text-hot">*</span>
            </label>
            <input
              id="customerEmail"
              name="customerEmail"
              aria-invalid={Boolean(state.fieldErrors?.customerEmail)}
              type="email"
              dir="ltr"
              required
              autoComplete="email"
              defaultValue={state.values?.customerEmail ?? defaultCustomerEmail}
              placeholder="player@example.com"
              className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
            />
            {state.fieldErrors?.customerEmail && (
              <p className="text-xs font-bold text-hot">
                {state.fieldErrors.customerEmail}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="customerPhone"
            className="block text-xs font-bold text-bone/85"
          >
            رقم الجوال أو واتساب (اختياري للدعم السريع)
          </label>
          <input
            id="customerPhone"
            name="customerPhone"
            aria-invalid={Boolean(state.fieldErrors?.customerPhone)}
            type="tel"
            dir="ltr"
            autoComplete="tel"
            defaultValue={state.values?.customerPhone ?? ""}
            placeholder="+966 50 000 0000"
            className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
          />
          {state.fieldErrors?.customerPhone && (
            <p className="text-xs font-bold text-hot">
              {state.fieldErrors.customerPhone}
            </p>
          )}
        </div>
      </section>

      {/* Section 2: Each product's own questions, set by the admin */}
      <section className="panel space-y-5 p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="stamp bg-tag px-2.5 text-base text-ink">2</span>
          <h2 className="font-display text-xl text-bone sm:text-2xl">
            {lines.length > 0 ? "بيانات التسليم لكل منتج" : "ملاحظات الطلب"}
          </h2>
        </div>

        {lines.map((line) => (
          <fieldset
            key={line.productId}
            className="space-y-4 rounded-xl border-2 border-bone/15 bg-ink p-4"
          >
            <legend className="px-2 text-sm font-bold text-lilac">
              <BidiText text={line.name} />
            </legend>
            {line.fields.map((field) => (
              <FieldControl
                key={field.id}
                field={field}
                error={state.answerErrors?.[field.id]}
              />
            ))}
          </fieldset>
        ))}

        <div className="space-y-1.5">
          <label
            htmlFor="customerNotes"
            className="block text-xs font-bold text-bone/85"
          >
            ملاحظات إضافية (اختياري)
          </label>
          <textarea
            id="customerNotes"
            name="customerNotes"
            rows={2}
            defaultValue={state.values?.customerNotes ?? ""}
            placeholder="مثال: المنصة المفضلة للتفعيل أو وقت الاستلام المناسب…"
            className="field w-full px-4 py-2.5 text-base sm:text-sm"
          />
        </div>
      </section>

      {/* Section 3: Hosted Payment Security Notice (No card fields ever stored on our site) */}
      <section className="panel panel-raised space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 -rotate-3 items-center justify-center rounded-xl border-2 border-bone/25 bg-brand text-bone shadow-[3px_3px_0_0_var(--tag)]">
            <ShieldCheckIcon className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-xl text-bone sm:text-2xl">
              3. الدفع الإلكتروني المشفّر
            </h2>
            <p className="text-xs leading-relaxed text-bone/70">
              لا يقوم متجرنا بحفظ أو طلب أرقام البطاقات البنكية. عند تأكيد الطلب
              يُحجز المخزون بالسعر والعملة المحفوظة. الدفع الإلكتروني غير متاح
              بعد، ولن يُخصم منك أي مبلغ الآن.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn-primary min-h-13 w-full px-6 py-3.5 text-xl"
        >
          <BoltIcon className="h-5 w-5" />
          <span>
            {isPending
              ? "جارٍ حجز المخزون وإنشاء الطلب…"
              : `تأكيد الطلب وحجز الباقات (${formattedTotal})`}
          </span>
        </button>
      </section>
    </form>
  );
}
