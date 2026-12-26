import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import type { Currency } from "@/lib/money";
import { SERVICE_LABELS, SERVICE_TYPES } from "./categories";
import { GlobeCurrencyIcon, SearchIcon, StoreEmblemIcon } from "./icons";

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
      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-200"
      title="تُعرض الأسعار تلقائياً حسب بلدك"
    >
      <GlobeCurrencyIcon className="h-3.5 w-3.5 text-blue-400" />
      <span className="text-slate-400">العملة:</span>
      <span className="font-semibold text-white">
        {CURRENCY_NAMES_AR[currency]}
      </span>
    </div>
  );
}

function CurrencyBadgeFallback() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs text-slate-400">
      <GlobeCurrencyIcon className="h-3.5 w-3.5 text-blue-400/60" />
      <span>العملة…</span>
    </div>
  );
}

export function StoreHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#090a0f]/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand & Main Navigation */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-center gap-3 focus:outline-none"
          >
            <StoreEmblemIcon className="h-9 w-9 shrink-0 shadow-[0_0_24px_rgba(37,99,235,0.45)] transition-transform duration-300 group-hover:scale-105" />
            <div className="flex flex-col">
              <span className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                بلاي فولت
              </span>
              <span className="text-[11px] text-slate-400">
                شحن ألعاب • مفاتيح رقمية • تأجير حسابات
              </span>
            </div>
          </Link>

          <nav
            aria-label="أقسام المتجر"
            className="hidden items-center gap-1 lg:flex"
          >
            <Link
              href="/#catalog"
              className="rounded-full px-3.5 py-1.5 text-sm font-semibold text-white/90 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              اكتشف المتجر
            </Link>
            {SERVICE_TYPES.map((service) => (
              <Link
                key={service}
                href={`/?service=${service}#catalog`}
                className="rounded-full px-3.5 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                {SERVICE_LABELS[service]}
              </Link>
            ))}
          </nav>
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/#catalog-search"
            aria-label="البحث في الألعاب والباقات"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08]"
          >
            <SearchIcon className="h-3.5 w-3.5 text-slate-300" />
            <span className="hidden sm:inline">ابحث في المتجر</span>
          </Link>
          <Suspense fallback={<CurrencyBadgeFallback />}>
            <VisitorCurrencyBadge />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
