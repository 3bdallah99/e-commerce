import { and, asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { db } from "@/db";
import { storePages, storeSettings } from "@/db/schema";
import {
  DEFAULT_SETTINGS,
  mergeSettings,
  type StoreSettings,
} from "./settings";

/** Marks everything here, so a change by the admin shows straight away. */
export const APPEARANCE_TAG = "appearance";

/**
 * The look of the store is part of pages built ahead of time, but some hosts
 * build without a database. Those pages then start with the usual look and get
 * the saved one within a minute of the first visit.
 */
async function orWhileBuilding<T>(query: Promise<T>, fallback: T): Promise<T> {
  try {
    return await query;
  } catch (error) {
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.warn("No database while building, so the usual look is used.");
    return fallback;
  }
}

/** What is saved right now, for the admin who is changing it. */
export async function readStoreSettings(): Promise<StoreSettings> {
  return mergeSettings(await db.select().from(storeSettings));
}

/**
 * Cached, so every page has its name and colours from the first moment. Other
 * copies of the app see a change after at most a minute.
 */
export async function getStoreSettings(): Promise<
  StoreSettings & { year: number }
> {
  "use cache";
  cacheLife("minutes");
  cacheTag(APPEARANCE_TAG);

  const settings = await orWhileBuilding(readStoreSettings(), DEFAULT_SETTINGS);
  // For the copyright line. A date can only be read in cached code.
  return { ...settings, year: new Date().getFullYear() };
}

/** The pages in the footer, in the admin's order. */
export async function listPublishedPages(): Promise<
  { slug: string; title: string }[]
> {
  "use cache";
  cacheLife("minutes");
  cacheTag(APPEARANCE_TAG);

  return orWhileBuilding(
    db
      .select({ slug: storePages.slug, title: storePages.title })
      .from(storePages)
      .where(eq(storePages.published, true))
      .orderBy(asc(storePages.position), asc(storePages.slug)),
    [],
  );
}

export const getPublishedPage = cache(async (slug: string) => {
  const [page] = await db
    .select()
    .from(storePages)
    .where(and(eq(storePages.slug, slug), eq(storePages.published, true)))
    .limit(1);
  return page ?? null;
});
