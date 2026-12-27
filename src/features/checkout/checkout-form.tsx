"use client";

import { useActionState } from "react";
import { BoltIcon, ShieldCheckIcon } from "@/features/catalog/icons";
import { type CheckoutActionState, placeOrderAction } from "./actions";

const INITIAL_STATE: CheckoutActionState = {};

export function CheckoutForm({
  requiresPlayerAccount,
  hasRentalLines,
  formattedTotal,
  defaultCustomerName = "",
  defaultCustomerEmail = "",
}: {
  requiresPlayerAccount: boolean;
  hasRentalLines: boolean;
  formattedTotal: string;
  defaultCustomerName?: string;
  defaultCustomerEmail?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    placeOrderAction,
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="space-y-6" noValidate>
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
            تُرسل الأكواد الرقمية وبيانات الحسابات المستأجرة وإشعارات الشحن إلى
            بريدك الإلكتروني.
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

      {/* Section 2: Gaming Account Details (Required for Top-Ups, helpful for Rentals) */}
      <section className="panel space-y-4 p-5 sm:p-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="stamp bg-tag px-2.5 text-base text-ink">2</span>
            <h2 className="font-display text-xl text-bone sm:text-2xl">
              تفاصيل حساب الألعاب والتسليم الرقمي
            </h2>
          </div>
          <p className="mt-1.5 text-xs text-bone/60">
            {requiresPlayerAccount
              ? "تحتوي سلتك على باقة شحن عملات — يرجى كتابة معرّف حسابك داخل اللعبة بدقة لإتمام الشحن."
              : hasRentalLines
                ? "تحتوي سلتك على تأجير حساب — يمكنك إضافة اسم منصتك أو أي ملاحظات لتسهيل التفعيل."
                : "اختياري: أضف معرّف حسابك أو أي ملاحظة تخص التفعيل الرقمي."}
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="playerAccountId"
            className="block text-xs font-bold text-bone/85"
          >
            معرّف الحساب داخل اللعبة{" "}
            {requiresPlayerAccount ? (
              <span className="text-hot">*</span>
            ) : (
              <span className="font-normal text-bone/55">(اختياري)</span>
            )}
          </label>
          <input
            id="playerAccountId"
            name="playerAccountId"
            type="text"
            dir="ltr"
            required={requiresPlayerAccount}
            defaultValue={state.values?.playerAccountId ?? ""}
            placeholder="Epic ID / PUBG ID / MLBB: User ID (Zone ID) / PSN ID"
            className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
          />
          {state.fieldErrors?.playerAccountId && (
            <p className="text-xs font-bold text-hot">
              {state.fieldErrors.playerAccountId}
            </p>
          )}
        </div>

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
              يُحجز المخزون فوراً بالسعر والعملة المحفوظة، وتتم عملية السداد عبر
              صفحة الدفع المستضافة والمشفّرة لبوابة{" "}
              <span dir="ltr" className="font-bold text-lilac">
                XPay
              </span>
              .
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
