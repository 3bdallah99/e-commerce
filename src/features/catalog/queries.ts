import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { categories, productFields, products } from "@/db/schema";
import type { ProductField } from "./field-answers";

/**
 * True for a product customers can see and buy: it is published, and so is its
 * category. Every query that shows or sells products must use this.
 */
export const isOnSale = sql`(${products.active} and ${inArray(
  products.serviceType,
  db
    .select({ slug: categories.slug })
    .from(categories)
    .where(eq(categories.hidden, false)),
)})`;

/** The categories customers see, in the admin's order. */
export const listVisibleCategories = cache(async () => {
  await connection();
  return db
    .select()
    .from(categories)
    .where(eq(categories.hidden, false))
    .orderBy(asc(categories.position), asc(categories.slug));
});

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
  extraImages: products.extraImages,
  bannerUrl: products.bannerUrl,
  specs: products.specs,
  warranty: products.warranty,
  deliverySteps: products.deliverySteps,
  featured: products.featured,
  priceMinor: products.priceMinor,
  stock: products.stock,
  createdAt: products.createdAt,
  category: categories,
};

export function listActiveProducts() {
  return db
    .select(productColumns)
    .from(products)
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(isOnSale)
    .orderBy(
      desc(products.featured),
      // The admin orders the featured products only.
      sql`case when ${products.featured} then ${products.featuredPosition} end`,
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
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(and(isOnSale, eq(products.slug, normalized)))
    .limit(1);

  return product ?? null;
}

/** Any product, hidden ones too. Callers must check for an admin first. */
export async function getProductForPreview(id: string) {
  const [product] = await db
    .select(productColumns)
    .from(products)
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(eq(products.id, id))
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
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(and(isOnSale, ne(products.id, currentId)))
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

/** What customers fill in for each of these products, in the admin's order. */
export async function listProductFields(
  productIds: readonly string[],
  client: Pick<typeof db, "select"> = db,
): Promise<Map<string, ProductField[]>> {
  const byProduct = new Map<string, ProductField[]>();
  if (productIds.length === 0) return byProduct;

  const rows = await client
    .select()
    .from(productFields)
    .where(inArray(productFields.productId, [...productIds]))
    .orderBy(asc(productFields.position), asc(productFields.id));

  for (const { productId, position: _, ...field } of rows) {
    const fields = byProduct.get(productId) ?? [];
    fields.push(field);
    byProduct.set(productId, fields);
  }
  return byProduct;
}

export type CatalogProduct = Awaited<
  ReturnType<typeof listActiveProducts>
>[number];
