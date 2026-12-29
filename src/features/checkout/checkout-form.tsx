"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { CheckoutSettings } from "@/features/appearance/settings";
import { BidiText } from "@/features/catalog/bidi-text";
import type { ProductField } from "@/features/catalog/field-answers";
import { FieldControl } from "@/features/catalog/field-control";
import {
  BoltIcon,
  ChevronDownIcon,
  ShieldCheckIcon,
} from "@/features/catalog/icons";
import { isPhoneCountry, OTHER_COUNTRY, PHONE_COUNTRIES } from "@/lib/phone";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import { type CheckoutActionState, placeOrderAction } from "./actions";
import { MAX_NOTES } from "./limits";

const INITIAL_STATE: CheckoutActionState = {};

export type CheckoutLine = {
  productId: string;
  name: string;
  fields: ProductField[];
};

function StepTitle({
  step,
  color,
  children,
}: {
  step: number;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={`stamp px-2.5 text-base ${color}`}>{step}</span>
      <h2 className="font-display text-xl text-bone sm:text-2xl">{children}</h2>
    </div>
  );
}

/** A number and the country it is in, so we can write to it on WhatsApp. */
function PhoneField({
  required,
  defaultCountry,
  defaultValue,
  error,
}: {
  required: boolean;
  defaultCountry: string;
  defaultValue: string;
  error?: string;
}) {
  const [country, setCountry] = useState(defaultCountry);
  const known = isPhoneCountry(country) ? PHONE_COUNTRIES[country] : null;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor="customerPhone"
        className="block text-xs font-bold text-bone/85"
      >
        رقم الجوال أو واتساب{" "}
        {required ? (
          <span className="text-hot">*</span>
        ) : (
          "(اختياري للدعم السريع)"
        )}
      </label>
      {/* Left to right, so it reads as one number after its country code. */}
      <div dir="ltr" className="flex gap-2">
        {/* Closed, it shows the code alone: names are too long for a phone. */}
        <span className="field relative flex min-h-12 w-24 shrink-0 items-center justify-between gap-1 px-3 text-base has-focus-visible:border-lilac sm:text-sm">
          <span aria-hidden="true">{known ? `+${known.code}` : "أخرى"}</span>
          <ChevronDownIcon className="h-4 w-4 shrink-0 text-bone/60" />
          <select
            name="phoneCountry"
            aria-label="دولة رقم الجوال"
            autoComplete="off"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer bg-ink-2 text-base text-bone opacity-0"
          >
            {Object.entries(PHONE_COUNTRIES).map(([key, { name, code }]) => (
              <option key={key} value={key}>
                {`${name} (\u200e+${code})`}
              </option>
            ))}
            <option value={OTHER_COUNTRY}>دولة أخرى</option>
          </select>
        </span>
        <input
          id="customerPhone"
          name="customerPhone"
          aria-invalid={Boolean(error)}
          aria-describedby={
            [!known && "customerPhone-help", error && "customerPhone-error"]
              .filter(Boolean)
              .join(" ") || undefined
          }
          type="tel"
          required={required}
          autoComplete="tel"
          maxLength={40}
          defaultValue={defaultValue}
          placeholder={known?.example ?? "+39 312 345 6789"}
          className="field min-h-12 w-full min-w-0 px-4 py-2.5 text-start text-base sm:text-sm"
        />
      </div>
      {!known && (
        <p id="customerPhone-help" className="text-xs text-bone/60">
          اكتب الرقم كاملاً مع + ورمز الدولة.
        </p>
      )}
      {error && (
        <p id="customerPhone-error" className="text-xs font-bold text-hot">
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutForm({
  lines,
  settings,
  paysByTransfer,
  formattedTotal,
  defaultPhoneCountry,
  defaultCustomerName = "",
  defaultCustomerEmail = "",
}: {
  /** The products in the cart that ask the customer for something. */
  lines: CheckoutLine[];
  /** What the admin asks every customer for. */
  settings: CheckoutSettings;
  /** The order page then tells the customer where to send the money. */
  paysByTransfer: boolean;
  formattedTotal: string;
  defaultPhoneCountry: string;
  defaultCustomerName?: string;
  defaultCustomerEmail?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    placeOrderAction,
    INITIAL_STATE,
  );

  const hasSecondStep = lines.length > 0 || settings.notes;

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
          <StepTitle step={1} color="bg-brand text-bone">
            بيانات الاستلام والتواصل
          </StepTitle>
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

        {settings.phone !== "hidden" && (
          <PhoneField
            required={settings.phone === "required"}
            defaultCountry={defaultPhoneCountry}
            defaultValue={state.values?.customerPhone ?? ""}
            error={state.fieldErrors?.customerPhone}
          />
        )}

        {settings.fields.map((field) => (
          <FieldControl
            key={field.id}
            field={field}
            error={state.answerErrors?.[field.id]}
          />
        ))}
      </section>

      {/* Section 2: Each product's own questions, set by the admin */}
      {hasSecondStep && (
        <section className="panel space-y-5 p-5 sm:p-6">
          <StepTitle step={2} color="bg-tag text-ink">
            {lines.length > 0 ? "بيانات التسليم لكل منتج" : "ملاحظات الطلب"}
          </StepTitle>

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

          {settings.notes && (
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
                maxLength={MAX_NOTES}
                defaultValue={state.values?.customerNotes ?? ""}
                placeholder="مثال: المنصة المفضلة للتفعيل أو وقت الاستلام المناسب…"
                className="field w-full px-4 py-2.5 text-base sm:text-sm"
              />
            </div>
          )}
        </section>
      )}

      {/* Section 3: Hosted Payment Security Notice (No card fields ever stored on our site) */}
      <section className="panel panel-raised space-y-5 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 -rotate-3 items-center justify-center rounded-xl border-2 border-bone/25 bg-brand text-bone shadow-[3px_3px_0_0_var(--tag)]">
            <ShieldCheckIcon className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-xl text-bone sm:text-2xl">
              {hasSecondStep ? 3 : 2}.{" "}
              {paysByTransfer ? "الدفع بالتحويل" : "الدفع الإلكتروني المشفّر"}
            </h2>
            <p className="text-xs leading-relaxed text-bone/70">
              {paysByTransfer
                ? "بعد تأكيد الطلب تظهر لك تعليمات التحويل في صفحة طلبك، ويُحجز المخزون بالسعر والعملة المحفوظة. نبدأ التنفيذ بعد وصول المبلغ. لا نطلب أرقام البطاقات البنكية."
                : "لا يقوم متجرنا بحفظ أو طلب أرقام البطاقات البنكية. عند تأكيد الطلب يُحجز المخزون بالسعر والعملة المحفوظة. الدفع الإلكتروني غير متاح بعد، ولن يُخصم منك أي مبلغ الآن."}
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
