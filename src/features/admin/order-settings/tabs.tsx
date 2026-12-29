"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "الطلبات" },
  { href: "/admin/orders/messages", label: "رسائل التسليم" },
  { href: "/admin/orders/details", label: "بيانات العميل" },
  { href: "/admin/orders/transfer", label: "الدفع بالتحويل" },
];

/** The list of orders and what the admin sets for all of them. */
export function OrderTabs() {
  const pathname = usePathname();
  // The first tab's address begins all the others, so it is matched last.
  const currentHref = TABS.findLast(({ href }) =>
    pathname.startsWith(href),
  )?.href;

  return (
    <nav
      aria-label="أجزاء الطلبات"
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
