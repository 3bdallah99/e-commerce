"use client";

import Link from "next/link";
import { useActionState } from "react";
import { BoltIcon, ShieldCheckIcon } from "@/features/catalog/icons";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import {
  type ClaimOrderActionState,
  claimGuestOrderAction,
  type SignInActionState,
  type SignUpActionState,
  signInAction,
  signUpAction,
} from "./actions";

const INITIAL_SIGN_IN: SignInActionState = {};
const INITIAL_SIGN_UP: SignUpActionState = {};
const INITIAL_CLAIM: ClaimOrderActionState = {};

export function AuthFormSkeleton({
  label = "جارٍ التحميل…",
}: {
  label?: string;
}) {
  return (
    <SkeletonContainer
      label={label}
      className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-16"
    >
      <div className="panel panel-raised space-y-6 p-6 sm:p-8">
        <div className="space-y-3">
          <SkeletonBlock className="h-6 w-24 rounded-md" />
          <SkeletonBlock className="h-9 w-3/4" />
          <SkeletonBlock className="h-4 w-full" />
        </div>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <SkeletonBlock className="h-3.5 w-24" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <SkeletonBlock className="h-3.5 w-32" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
          <SkeletonBlock className="h-12 w-full rounded-lg" />
        </div>
        <div className="stitch-t flex items-center justify-between pt-4">
          <SkeletonBlock className="h-4 w-28" />
          <SkeletonBlock className="h-4 w-24" />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export function SignInForm({
  nextPath,
  storeName,
}: {
  nextPath: string;
  storeName: string;
}) {
  const [state, formAction, isPending] = useActionState(
    signInAction,
    INITIAL_SIGN_IN,
  );

  const signUpHref =
    nextPath && nextPath !== "/account"
      ? `/sign-up?next=${encodeURIComponent(nextPath)}`
      : "/sign-up";

  return (
    <div className="panel panel-raised tape space-y-6 p-6 sm:p-8">
      <div className="space-y-2">
        <span className="stamp bg-brand text-sm text-bone">دخول الأعضاء</span>
        <h1 className="font-display text-3xl text-bone sm:text-4xl">
          <span className="marker">تسجيل الدخول إلى {storeName}</span>
        </h1>
        <p className="text-xs leading-relaxed text-bone/65 sm:text-sm">
          ادخل لمتابعة طلبات الشحن والأكواد والحسابات المستأجرة عبر جميع أجهزتك.
        </p>
      </div>

      <form action={formAction} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={nextPath} />

        {state.error && (
          <div
            role="alert"
            className="rounded-xl border-2 border-hot/60 bg-hot/10 px-4 py-3 text-xs font-bold text-hot sm:text-sm"
          >
            {state.error}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="signInEmail"
            className="block text-xs font-bold text-bone/85"
          >
            البريد الإلكتروني <span className="text-hot">*</span>
          </label>
          <input
            id="signInEmail"
            name="email"
            type="email"
            dir="ltr"
            required
            autoComplete="email"
            defaultValue={state.email ?? ""}
            placeholder="player@example.com"
            className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="signInPassword"
            className="block text-xs font-bold text-bone/85"
          >
            كلمة المرور <span className="text-hot">*</span>
          </label>
          <input
            id="signInPassword"
            name="password"
            type="password"
            dir="ltr"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn-primary min-h-12 w-full px-6 py-3.5 text-xl"
        >
          <BoltIcon className="h-5 w-5" />
          <span>{isPending ? "جارٍ تسجيل الدخول…" : "تسجيل الدخول"}</span>
        </button>
      </form>

      <div className="stitch-t flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-bone/70 sm:text-sm">
        <span>ليس لديك حساب بعد؟</span>
        <Link
          href={signUpHref}
          className="font-bold text-tag underline decoration-2 underline-offset-4 hover:text-lilac"
        >
          إنشاء حساب جديد
        </Link>
      </div>
    </div>
  );
}

export function SignUpForm({
  nextPath,
  storeName,
}: {
  nextPath: string;
  storeName: string;
}) {
  const [state, formAction, isPending] = useActionState(
    signUpAction,
    INITIAL_SIGN_UP,
  );

  const signInHref =
    nextPath && nextPath !== "/account"
      ? `/sign-in?next=${encodeURIComponent(nextPath)}`
      : "/sign-in";

  return (
    <div className="panel panel-raised tape-lilac space-y-6 p-6 sm:p-8">
      <div className="space-y-2">
        <span className="stamp bg-tag text-sm text-ink">حساب جديد</span>
        <h1 className="font-display text-3xl text-bone sm:text-4xl">
          <span className="marker">أنشئ حسابك في {storeName}</span>
        </h1>
        <p className="text-xs leading-relaxed text-bone/65 sm:text-sm">
          احفظ سجل طلباتك وأكوادك الرقمية وتفاصيل الحسابات المستأجرة للوصول
          إليها من أي جهاز.
        </p>
      </div>

      <form action={formAction} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={nextPath} />

        {state.formError && (
          <div
            role="alert"
            className="rounded-xl border-2 border-hot/60 bg-hot/10 px-4 py-3 text-xs font-bold text-hot sm:text-sm"
          >
            {state.formError}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="signUpName"
            className="block text-xs font-bold text-bone/85"
          >
            الاسم الكامل <span className="text-hot">*</span>
          </label>
          <input
            id="signUpName"
            name="name"
            type="text"
            required
            autoComplete="name"
            defaultValue={state.values?.name ?? ""}
            placeholder="مثال: عبد الله محمد"
            className="field min-h-12 w-full px-4 py-2.5 text-base sm:text-sm"
          />
          {state.fieldErrors?.name && (
            <p className="text-xs font-bold text-hot">
              {state.fieldErrors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="signUpEmail"
            className="block text-xs font-bold text-bone/85"
          >
            البريد الإلكتروني <span className="text-hot">*</span>
          </label>
          <input
            id="signUpEmail"
            name="email"
            type="email"
            dir="ltr"
            required
            autoComplete="email"
            defaultValue={state.values?.email ?? ""}
            placeholder="player@example.com"
            className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
          />
          {state.fieldErrors?.email && (
            <p className="text-xs font-bold text-hot">
              {state.fieldErrors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="signUpPassword"
            className="block text-xs font-bold text-bone/85"
          >
            كلمة المرور (8 أحرف على الأقل) <span className="text-hot">*</span>
          </label>
          <input
            id="signUpPassword"
            name="password"
            type="password"
            dir="ltr"
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="••••••••"
            className="field min-h-12 w-full px-4 py-2.5 text-start text-base sm:text-sm"
          />
          {state.fieldErrors?.password && (
            <p className="text-xs font-bold text-hot">
              {state.fieldErrors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn-primary min-h-12 w-full px-6 py-3.5 text-xl"
        >
          <ShieldCheckIcon className="h-5 w-5" />
          <span>{isPending ? "جارٍ إنشاء الحساب…" : "إنشاء الحساب"}</span>
        </button>
      </form>

      <div className="stitch-t flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-bone/70 sm:text-sm">
        <span>لديك حساب بالفعل؟</span>
        <Link
          href={signInHref}
          className="font-bold text-tag underline decoration-2 underline-offset-4 hover:text-lilac"
        >
          تسجيل الدخول
        </Link>
      </div>
    </div>
  );
}

export function ClaimGuestOrderForm() {
  const [state, formAction, isPending] = useActionState(
    claimGuestOrderAction,
    INITIAL_CLAIM,
  );

  return (
    <section className="panel space-y-4 p-5 sm:p-6">
      <div>
        <span className="stamp bg-lilac text-xs text-ink">ربط طلب سابق</span>
        <h2 className="mt-2 font-display text-xl text-bone sm:text-2xl">
          طلبت كزائر قبل إنشاء حسابك؟
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-bone/65">
          أدخل رقم الطلب المرجعي والبريد الإلكتروني المستخدم عند الشراء لربطه
          بحسابك الدائم.
        </p>
      </div>

      <form action={formAction} className="space-y-3.5" noValidate>
        {state.message && (
          <div
            role="status"
            className={`rounded-xl border-2 px-3.5 py-2.5 text-xs font-bold ${
              state.ok
                ? "border-ok/60 bg-ok/10 text-ok"
                : "border-hot/60 bg-hot/10 text-hot"
            }`}
          >
            {state.message}
          </div>
        )}

        <div className="space-y-1">
          <label
            htmlFor="claimOrderNumber"
            className="block text-xs font-bold text-bone/85"
          >
            رقم الطلب المرجعي
          </label>
          <input
            id="claimOrderNumber"
            name="orderNumber"
            type="text"
            dir="ltr"
            required
            placeholder="PV-20261227-XXXXXX"
            className="field min-h-11 w-full px-3.5 py-2 text-start font-mono text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="claimCustomerEmail"
            className="block text-xs font-bold text-bone/85"
          >
            البريد الإلكتروني للطلب
          </label>
          <input
            id="claimCustomerEmail"
            name="customerEmail"
            type="email"
            dir="ltr"
            required
            placeholder="player@example.com"
            className="field min-h-11 w-full px-3.5 py-2 text-start text-base sm:text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn-brand min-h-11 w-full px-5 py-2.5 text-base"
        >
          {isPending ? "جارٍ الربط…" : "ربط الطلب بحسابي"}
        </button>
      </form>
    </section>
  );
}
