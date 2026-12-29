import { asc, count, eq, getTableColumns } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { requireAdminSession } from "./auth";

/** Every category, hidden ones too, with how many products it holds. */
export async function listCategories() {
  await requireAdminSession();
  return db
    .select({
      ...getTableColumns(categories),
      // Archived products count: they still belong to the category.
      productCount: count(products.id),
    })
    .from(categories)
    .leftJoin(products, eq(products.serviceType, categories.slug))
    .groupBy(categories.slug)
    .orderBy(asc(categories.position), asc(categories.slug));
}

export type AdminCategory = Awaited<ReturnType<typeof listCategories>>[number];

export async function getCategory(slug: string): Promise<AdminCategory | null> {
  const all = await listCategories();
  return all.find((category) => category.slug === slug) ?? null;
}
