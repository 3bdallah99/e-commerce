import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { categories, products, storePages } from "@/db/schema";
import { readStoreSettings } from "@/features/appearance/queries";
import type { StoreSettings } from "@/features/appearance/settings";
import { isForGame } from "@/features/catalog/filters";
import { requireAdminSession } from "../auth";

/** Straight from the database, so nothing old is edited and saved again. */
export async function getSettingsForAdmin(): Promise<StoreSettings> {
  await requireAdminSession();
  return readStoreSettings();
}

/** What the pickers of the home page show about each product. */
export type FeaturedChoice = {
  id: string;
  name: string;
  imageUrl: string | null;
  featured: boolean;
  /** Why customers do not see it on the home page now, if they do not. */
  problem: "hidden" | "sold-out" | null;
};

export async function listFeaturedChoices(): Promise<FeaturedChoice[]> {
  await requireAdminSession();
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      imageUrl: products.imageUrl,
      featured: products.featured,
      active: products.active,
      stock: products.stock,
      categoryHidden: categories.hidden,
    })
    .from(products)
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(isNull(products.archivedAt))
    .orderBy(
      desc(products.featured),
      asc(products.featuredPosition),
      desc(products.createdAt),
      asc(products.name),
    );
  return rows.map(({ active, stock, categoryHidden, ...product }) => ({
    ...product,
    problem:
      !active || categoryHidden ? "hidden" : stock <= 0 ? "sold-out" : null,
  }));
}

/** How many published products each game finds, by its key. */
export async function countProductsByGame(
  games: StoreSettings["games"]["list"],
): Promise<Record<string, number>> {
  await requireAdminSession();
  const published = await db
    .select({
      name: products.name,
      gameTitle: products.gameTitle,
      platform: products.platform,
    })
    .from(products)
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(and(eq(products.active, true), eq(categories.hidden, false)));
  return Object.fromEntries(
    games.map((game) => [
      game.key,
      published.filter((product) => isForGame(product, game)).length,
    ]),
  );
}

export async function listStorePages() {
  await requireAdminSession();
  return db
    .select()
    .from(storePages)
    .orderBy(asc(storePages.position), asc(storePages.slug));
}

export type AdminStorePage = Awaited<ReturnType<typeof listStorePages>>[number];

export async function getStorePage(
  slug: string,
): Promise<AdminStorePage | null> {
  const pages = await listStorePages();
  return pages.find((page) => page.slug === slug) ?? null;
}
