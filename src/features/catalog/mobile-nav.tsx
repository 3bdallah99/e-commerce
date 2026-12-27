"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SERVICE_LABELS, SERVICE_TYPES } from "./categories";
import {
  BoltIcon,
  ClockTimerIcon,
  GamepadIcon,
  GlobeCurrencyIcon,
  HomeIcon,
  SearchIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  UserIcon,
} from "./icons";

export function MobileMenuDrawer({
  currencyLabel,
  accountHref = "/sign-in",
  accountLabel = "تسجيل الدخول / حساب جديد",
  isAdmin = false,
}: {
  currencyLabel?: string;
  accountHref?: string;
  accountLabel?: string;
  isAdmin?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "إغلاق القائمة" : "فتح قائمة الأقسام"}
        className="btn-ghost h-10 w-10"
      >
        {open ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path
              d="M4 7H20M4 12H20M4 17H14"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </svg>
        )}
      </button>

      {open && (
        <div className="stitch-b absolute inset-x-0 top-full bg-ink-2 px-4 py-4 shadow-[0_24px_0_0_rgba(12,9,20,0.6)]">
          <nav aria-label="قائمة الجوال" className="grid gap-2">
            <Link
              href="/#catalog"
              onClick={() => setOpen(false)}
              className="chip min-h-12 justify-between px-4 py-2.5 text-base"
              data-active="true"
            >
              <span>كل العروض والباقات</span>
              <span className="text-xs">تصفح</span>
            </Link>

            {SERVICE_TYPES.map((service) => (
              <Link
                key={service}
                href={`/?service=${service}#catalog`}
                onClick={() => setOpen(false)}
                className="chip min-h-12 px-4 py-2.5 text-base"
              >
                {SERVICE_LABELS[service]}
              </Link>
            ))}

            <Link
              href="/orders"
              onClick={() => setOpen(false)}
              className="chip min-h-12 justify-between border-tag/45 px-4 py-2.5 text-base text-tag"
            >
              <span>متابعة الطلبات الرقمية</span>
              <span className="text-xs">تتبّع</span>
            </Link>

            <Link
              href={accountHref}
              onClick={() => setOpen(false)}
              className="chip min-h-12 justify-between border-lilac/45 px-4 py-2.5 text-base text-lilac"
            >
              <span className="flex items-center gap-2">
                <UserIcon className="h-4 w-4" />
                <span>{accountLabel}</span>
              </span>
              <span className="text-xs">الحساب</span>
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="chip min-h-12 justify-between border-ok/55 px-4 py-2.5 text-base text-ok"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheckIcon className="h-4 w-4" />
                  <span>لوحة الإدارة والطلبات</span>
                </span>
                <span className="text-xs">إدارة</span>
              </Link>
            )}
          </nav>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-bone/15 pt-3 text-xs">
            {currencyLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-bone/25 px-3 py-1.5 text-bone">
                <GlobeCurrencyIcon className="h-3.5 w-3.5 text-lilac" />
                <span>العملة: {currencyLabel}</span>
              </span>
            )}

            <Link
              href="/#catalog-search"
              onClick={() => setOpen(false)}
              className="btn-brand px-3.5 py-1.5 text-sm"
            >
              <SearchIcon className="h-3.5 w-3.5" />
              <span>ابحث عن لعبة أو شحن</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function MobileBottomNav({ cartCount }: { cartCount: number }) {
  const pathname = usePathname();

  const items = [
    {
      href: "/",
      label: "الرئيسية",
      icon: HomeIcon,
      active: pathname === "/",
    },
    {
      href: "/?service=topup#catalog",
      label: "شحن فوري",
      icon: BoltIcon,
      active: false,
    },
    {
      href: "/?service=rental#catalog",
      label: "تأجير",
      icon: ClockTimerIcon,
      active: false,
    },
    {
      href: "/?service=game#catalog",
      label: "الألعاب",
      icon: GamepadIcon,
      active: false,
    },
    {
      href: "/cart",
      label: "السلة",
      icon: ShoppingBagIcon,
      active: pathname === "/cart" || pathname === "/checkout",
      badge: cartCount,
    },
  ];

  return (
    <nav
      aria-label="التنقل السريع للجوال"
      className="pb-safe stitch-t fixed inset-x-0 bottom-0 z-40 bg-ink-2 lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold transition-colors ${
                item.active ? "text-bone" : "text-bone/55 hover:text-bone"
              }`}
            >
              <span className="relative">
                <item.icon className="h-5 w-5" />
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="absolute -top-1.5 -start-2.5 inline-flex min-w-4 items-center justify-center rounded bg-tag px-1 font-display text-[11px] leading-4 text-ink">
                    {item.badge}
                  </span>
                )}
              </span>
              <span className={item.active ? "marker truncate" : "truncate"}>
                {item.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
