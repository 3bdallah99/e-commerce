import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

const productColumns = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  serviceType: products.serviceType,
  gameTitle: products.gameTitle,
  platform: products.platform,
  deliveryLabel: products.deliveryLabel,
  rentalDuration: products.rentalDuration,
  imageUrl: products.imageUrl,
  bannerUrl: products.bannerUrl,
  featured: products.featured,
  priceMinor: products.priceMinor,
  stock: products.stock,
  createdAt: products.createdAt,
};

export function listActiveProducts() {
  return db
    .select(productColumns)
    .from(products)
    .where(eq(products.active, true))
    .orderBy(
      desc(products.featured),
      desc(products.createdAt),
      asc(products.name),
    );
}

export async function getActiveProductBySlug(slug: string) {
  const normalized = slug.trim().toLowerCase();
  if (!normalized || !/^[a-z0-9-]+$/.test(normalized)) return null;

  const [product] = await db
    .select(productColumns)
    .from(products)
    .where(and(eq(products.active, true), eq(products.slug, normalized)))
    .limit(1);

  return product ?? null;
}

export async function listRelatedProducts(
  currentId: string,
  serviceType: string,
  gameTitle: string,
  limit = 4,
) {
  const candidates = await db
    .select(productColumns)
    .from(products)
    .where(and(eq(products.active, true), ne(products.id, currentId)))
    .orderBy(desc(products.stock), asc(products.name))
    .limit(16);

  return candidates
    .sort((a, b) => {
      const aScore =
        (a.gameTitle === gameTitle ? 2 : 0) +
        (a.serviceType === serviceType ? 1 : 0);
      const bScore =
        (b.gameTitle === gameTitle ? 2 : 0) +
        (b.serviceType === serviceType ? 1 : 0);
      return bScore - aScore;
    })
    .slice(0, limit);
}

export type CatalogProduct = Awaited<
  ReturnType<typeof listActiveProducts>
>[number];
