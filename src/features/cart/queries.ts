import { and, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { products } from "@/db/schema";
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

export async function getHeaderCartCount(): Promise<number> {
  const cookieStore = await cookies();
  const entries = parseCartCookie(cookieStore.get(CART_COOKIE_NAME)?.value);
  return countCartUnits(entries);
}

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
      serviceType: products.serviceType,
      gameTitle: products.gameTitle,
      platform: products.platform,
      deliveryLabel: products.deliveryLabel,
      rentalDuration: products.rentalDuration,
      imageUrl: products.imageUrl,
      priceMinor: products.priceMinor,
      stock: products.stock,
    })
    .from(products)
    .where(and(eq(products.active, true), inArray(products.id, ids)));

  const map = new Map<string, CartProductRecord>(
    rows.map((row) => [row.id.toLowerCase(), row]),
  );

  return calculateCartPricing(entries, map, pricing);
}
