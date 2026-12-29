"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/appearance", label: "الهوية" },
  { href: "/admin/appearance/home", label: "الصفحة الرئيسية" },
  { href: "/admin/appearance/ticker", label: "الشريط المتحرك" },
  { href: "/admin/appearance/games", label: "أزرار الألعاب" },
  { href: "/admin/appearance/footer", label: "آخر الصفحة" },
  { href: "/admin/appearance/contact", label: "التواصل" },
  { href: "/admin/appearance/pages", label: "الصفحات" },
];

export function AppearanceTabs() {
  const pathname = usePathname();
  // The first tab's address begins all the others, so it is matched last.
  const currentHref = TABS.findLast(({ href }) =>
    pathname.startsWith(href),
  )?.href;

  return (
    <nav
      aria-label="أجزاء شكل المتجر"
      className="mb-5 flex flex-wrap gap-2 border-b border-bone/12 pb-4"
    >
      {TABS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === currentHref ? "true" : undefined}
          className="adm-btn"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
