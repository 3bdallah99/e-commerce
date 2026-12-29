import { and, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { isOnSale } from "@/features/catalog/queries";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import {
  CART_COOKIE_NAME,
  countCartUnits,
  parseCartCookie,
} from "./cart-cookie";
import {
  type CartProductRecord,
  type ComputedCart,
  calculateCartPricing,
} from "./pricing";

/** Counts what the cart page shows, so not a product that was hidden since. */
export const getHeaderCartCount = cache(async (): Promise<number> => {
  const cookieStore = await cookies();
  const entries = parseCartCookie(cookieStore.get(CART_COOKIE_NAME)?.value);
  if (entries.length === 0) return 0;

  const ids = entries.map((entry) => entry.productId);
  const rows = await db
    .select({ id: products.id })
    .from(products)
    .where(and(isOnSale, inArray(products.id, ids)));
  const onSale = new Set(rows.map(({ id }) => id));
  return countCartUnits(entries.filter((entry) => onSale.has(entry.productId)));
});

export async function loadServerCart(): Promise<ComputedCart> {
  const [cookieStore, pricing] = await Promise.all([
    cookies(),
    getVisitorPricing(),
  ]);
  const entries = parseCartCookie(cookieStore.get(CART_COOKIE_NAME)?.value);

  if (entries.length === 0) {
    return calculateCartPricing([], new Map(), pricing);
  }

  const ids = entries.map((e) => e.productId);
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      category: { badge: categories.badge, color: categories.color },
      gameTitle: products.gameTitle,
      platform: products.platform,
      deliveryLabel: products.deliveryLabel,
      rentalDuration: products.rentalDuration,
      imageUrl: products.imageUrl,
      priceMinor: products.priceMinor,
      stock: products.stock,
    })
    .from(products)
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(and(isOnSale, inArray(products.id, ids)));

  const map = new Map<string, CartProductRecord>(
    rows.map((row) => [row.id.toLowerCase(), row]),
  );

  return calculateCartPricing(entries, map, pricing);
}
