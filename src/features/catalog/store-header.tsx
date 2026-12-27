import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BrandLogo } from "@/features/brand/logo";
import { Marquee } from "@/features/brand/marquee";
import { getHeaderCartCount } from "@/features/cart/queries";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { getServerSession, isAdminRole } from "@/lib/auth";
import type { Currency } from "@/lib/money";
import { SERVICE_LABELS, SERVICE_TYPES } from "./categories";
import {
  GlobeCurrencyIcon,
  SearchIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  UserIcon,
} from "./icons";
import { MobileBottomNav, MobileMenuDrawer } from "./mobile-nav";

const CURRENCY_NAMES_AR: Record<Currency, string> = {
  SAR: "ريال سعودي",
  EGP: "جنيه مصري",
  USD: "دولار أمريكي",
  EUR: "يورو",
  AED: "درهم إماراتي",
  GBP: "جنيه إسترليني",
};

async function VisitorCurrencyBadge() {
  await connection();
  const { currency } = await getVisitorPricing();

  return (
    <div
      className="hidden items-center gap-2 rounded-md border-2 border-bone/25 px-3 py-1.5 text-xs font-semibold text-bone sm:inline-flex"
      title="تُعرض الأسعار تلقائياً حسب بلدك"
    >
      <GlobeCurrencyIcon className="h-4 w-4 text-lilac" />
      <span className="text-bone/60">العملة</span>
      <span>{CURRENCY_NAMES_AR[currency]}</span>
    </div>
  );
}

function CurrencyBadgeFallback() {
  return (
    <div className="hidden items-center gap-2 rounded-md border-2 border-bone/15 px-3 py-1.5 text-xs text-bone/50 sm:inline-flex">
      <GlobeCurrencyIcon className="h-4 w-4" />
      <span>العملة…</span>
    </div>
  );
}

async function MobileDrawerStream() {
  await connection();
  const [{ currency }, session] = await Promise.all([
    getVisitorPricing(),
    getServerSession(),
  ]);
  return (
    <MobileMenuDrawer
      currencyLabel={CURRENCY_NAMES_AR[currency]}
      accountHref={session ? "/account" : "/sign-in"}
      accountLabel={session ? "حسابي وطلباتي" : "تسجيل الدخول / حساب جديد"}
      isAdmin={Boolean(session && isAdminRole(session.user.role))}
    />
  );
}

async function HeaderAccountPill() {
  const session = await getServerSession();
  const isAdmin = Boolean(session && isAdminRole(session.user.role));

  return (
    <>
      {isAdmin && (
        <Link
          href="/admin"
          className="btn-ghost hidden min-h-10 border-tag/50 px-3 py-1.5 text-sm text-tag sm:inline-flex"
        >
          <ShieldCheckIcon className="h-4 w-4" />
          <span>الإدارة</span>
        </Link>
      )}
      <Link
        href={session ? "/account" : "/sign-in"}
        aria-label={session ? "حسابي" : "تسجيل الدخول"}
        className="btn-ghost min-h-10 min-w-10 px-3 py-1.5 text-sm"
      >
        <UserIcon className="h-4 w-4" />
        <span className="hidden md:inline">{session ? "حسابي" : "دخول"}</span>
      </Link>
    </>
  );
}

function AccountPillFallback() {
  return (
    <Link
      href="/account"
      aria-label="حسابي"
      className="btn-ghost min-h-10 min-w-10 px-3 py-1.5 text-sm"
    >
      <UserIcon className="h-4 w-4" />
      <span className="hidden md:inline">حسابي</span>
    </Link>
  );
}

async function HeaderCartPill() {
  const count = await getHeaderCartCount();

  return (
    <Link
      href="/cart"
      aria-label={count > 0 ? `سلة المشتريات (${count})` : "سلة المشتريات"}
      className="btn-brand min-h-10 px-3 py-1.5 text-sm sm:px-4"
    >
      <ShoppingBagIcon className="h-4 w-4" />
      <span className="hidden sm:inline">السلة</span>
      {count > 0 && (
        <span className="inline-flex min-w-5 items-center justify-center rounded bg-tag px-1.5 font-display text-[13px] leading-5 text-ink">
          {count}
        </span>
      )}
    </Link>
  );
}

function CartPillFallback() {
  return (
    <Link
      href="/cart"
      aria-label="سلة المشتريات"
      className="btn-brand min-h-10 px-3 py-1.5 text-sm sm:px-4"
    >
      <ShoppingBagIcon className="h-4 w-4" />
      <span className="hidden sm:inline">السلة</span>
    </Link>
  );
}

async function MobileBottomDockStream() {
  const count = await getHeaderCartCount();
  return <MobileBottomNav cartCount={count} />;
}

export function StoreHeader() {
  return (
    <>
      <header className="sticky top-0 z-40">
        <Marquee />

        <div className="stitch-b relative bg-ink/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-3.5 py-2.5 sm:gap-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 lg:gap-8">
              <Suspense fallback={<MobileMenuDrawer />}>
                <MobileDrawerStream />
              </Suspense>

              <Link
                href="/"
                aria-label="بلاي فولت — الصفحة الرئيسية"
                className="group min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-lilac"
              >
                <BrandLogo />
              </Link>

              <nav
                aria-label="أقسام المتجر"
                className="hidden items-center gap-1 lg:flex"
              >
                <Link
                  href="/#catalog"
                  className="rounded-md px-3 py-1.5 font-display text-lg text-bone transition-colors hover:text-lilac"
                >
                  <span className="marker">المتجر</span>
                </Link>
                {SERVICE_TYPES.map((service) => (
                  <Link
                    key={service}
                    href={`/?service=${service}#catalog`}
                    className="rounded-md px-3 py-1.5 font-display text-lg text-bone/75 transition-colors hover:text-lilac"
                  >
                    {SERVICE_LABELS[service]}
                  </Link>
                ))}
                <Link
                  href="/orders"
                  className="rounded-md px-3 py-1.5 font-display text-lg text-tag transition-colors hover:text-lilac"
                >
                  متابعة طلب
                </Link>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/#catalog-search"
                aria-label="البحث في الألعاب والباقات"
                className="btn-ghost min-h-10 min-w-10 px-3 py-1.5 text-sm"
              >
                <SearchIcon className="h-4 w-4" />
                <span className="hidden md:inline">بحث</span>
              </Link>

              <Suspense fallback={<CurrencyBadgeFallback />}>
                <VisitorCurrencyBadge />
              </Suspense>

              <Suspense fallback={<AccountPillFallback />}>
                <HeaderAccountPill />
              </Suspense>

              <Suspense fallback={<CartPillFallback />}>
                <HeaderCartPill />
              </Suspense>
            </div>
          </div>
        </div>
      </header>

      {/* Rendered outside <header> so it is not trapped by the sticky header */}
      <Suspense fallback={null}>
        <MobileBottomDockStream />
      </Suspense>
    </>
  );
}
