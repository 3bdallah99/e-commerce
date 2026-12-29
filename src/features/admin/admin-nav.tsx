"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GamepadIcon,
  GridIcon,
  PaletteIcon,
  ShoppingBagIcon,
} from "@/features/catalog/icons";

const LINKS = [
  { href: "/admin", label: "الطلبات", icon: ShoppingBagIcon },
  { href: "/admin/products", label: "المنتجات", icon: GamepadIcon },
  { href: "/admin/categories", label: "الأقسام", icon: GridIcon },
  { href: "/admin/appearance", label: "شكل المتجر", icon: PaletteIcon },
];

export function AdminNav() {
  const pathname = usePathname();
  // Order pages have no part of their own in the address, so orders are last.
  const currentHref =
    LINKS.findLast(({ href }) => pathname.startsWith(href))?.href ?? "/admin";

  return (
    <nav
      aria-label="أقسام الإدارة"
      className="no-scrollbar flex max-w-full gap-1 overflow-x-auto md:flex-col"
    >
      {LINKS.map(({ href, label, icon: Icon }) => {
        const current = href === currentHref;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-sm md:px-3 font-semibold ${
              current
                ? "bg-brand/30 text-bone"
                : "text-bone/75 hover:bg-ink-3 hover:text-bone"
            }`}
          >
            {/* All the names must fit on a phone. */}
            <Icon className="hidden h-5 w-5 min-[480px]:block" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
