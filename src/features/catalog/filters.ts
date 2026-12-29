import type { Game } from "@/features/appearance/settings";
import { normalizeForSearch } from "@/lib/arabic";

export const SORT_KEYS = [
  "featured",
  "price-asc",
  "price-desc",
  "name-asc",
] as const;

export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  featured: "المميزة أولاً",
  "price-asc": "الأقل سعراً",
  "price-desc": "الأعلى سعراً",
  "name-asc": "الاسم (أ – ي)",
};

export type CatalogFilters = {
  q: string;
  /** The slug of a category. */
  service: string | null;
  /** The key of a game that has a button. */
  game: string | null;
  sort: SortKey;
  inStock: boolean;
};

export type FilterableProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  serviceType: string;
  category: { name: string };
  gameTitle: string;
  platform: string;
  priceMinor: number;
  stock: number;
  featured?: boolean;
};

type RawSearchParams = Record<string, string | string[] | undefined>;

function firstString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function isSortKey(value: string): value is SortKey {
  return (SORT_KEYS as readonly string[]).includes(value);
}

/** Validates and normalizes untrusted URL query parameters on the server. */
export function parseCatalogFilters(
  raw: RawSearchParams = {},
  categorySlugs: readonly string[] = [],
  games: readonly Game[] = [],
): CatalogFilters {
  const q = firstString(raw.q).trim().slice(0, 80);
  const rawService = firstString(raw.service).trim().toLowerCase();
  const rawGame = firstString(raw.game).trim().toLowerCase();
  const rawSort = firstString(raw.sort).trim().toLowerCase();
  const rawStock = firstString(raw.inStock).trim().toLowerCase();

  return {
    q,
    service: categorySlugs.includes(rawService) ? rawService : null,
    game: games.some(({ key, hidden }) => key === rawGame && !hidden)
      ? rawGame
      : null,
    sort: isSortKey(rawSort) ? rawSort : "featured",
    inStock: rawStock === "1" || rawStock === "true",
  };
}

export function hasActiveFilters(filters: CatalogFilters): boolean {
  return Boolean(
    filters.q ||
      filters.service ||
      filters.game ||
      filters.inStock ||
      filters.sort !== "featured",
  );
}

export function countProductsByService<T extends { serviceType: string }>(
  items: readonly T[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    counts[item.serviceType] = (counts[item.serviceType] ?? 0) + 1;
  }
  return counts;
}

/** What tells which game a product is for. */
function productIdentity(
  item: Pick<FilterableProduct, "name" | "gameTitle" | "platform">,
): string {
  return normalizeForSearch(
    [item.name, item.gameTitle, item.platform].join(" "),
  );
}

export function isForGame(
  item: Pick<FilterableProduct, "name" | "gameTitle" | "platform">,
  game: Game,
): boolean {
  const identity = productIdentity(item);
  return game.match.some((name) => identity.includes(normalizeForSearch(name)));
}

export function filterAndSortProducts<T extends FilterableProduct>(
  items: readonly T[],
  filters: CatalogFilters,
  games: readonly Game[] = [],
): T[] {
  const words = normalizeForSearch(filters.q).split(/\s+/).filter(Boolean);
  const gameFilter = games.find(({ key }) => key === filters.game);

  const filtered = items.filter((item) => {
    if (filters.service && item.serviceType !== filters.service) return false;
    if (filters.inStock && item.stock <= 0) return false;

    if (gameFilter && !isForGame(item, gameFilter)) return false;
    if (words.length === 0) return true;

    // Customers write in Arabic what products name in English.
    const text = [
      productIdentity(item),
      normalizeForSearch(
        [
          item.description,
          item.category.name,
          item.slug,
          ...games
            .filter((game) => isForGame(item, game))
            .flatMap((game) => [game.label, game.words]),
        ].join(" "),
      ),
    ].join(" ");
    return words.every((word) => text.includes(word));
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case "price-asc":
        return (
          a.priceMinor - b.priceMinor || a.name.localeCompare(b.name, "ar")
        );
      case "price-desc":
        return (
          b.priceMinor - a.priceMinor || a.name.localeCompare(b.name, "ar")
        );
      case "name-asc":
        return a.name.localeCompare(b.name, "ar");
      default: {
        const aAvailable = a.stock > 0 ? 1 : 0;
        const bAvailable = b.stock > 0 ? 1 : 0;
        if (bAvailable !== aAvailable) return bAvailable - aAvailable;
        const aFeatured = a.featured ? 1 : 0;
        const bFeatured = b.featured ? 1 : 0;
        return bFeatured - aFeatured;
      }
    }
  });
}

export function buildCatalogHref(
  current: CatalogFilters,
  overrides: Partial<CatalogFilters>,
): string {
  const next = { ...current, ...overrides };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.service) params.set("service", next.service);
  if (next.game) params.set("game", next.game);
  if (next.sort !== "featured") params.set("sort", next.sort);
  if (next.inStock) params.set("inStock", "1");

  const query = params.toString();
  return query ? `/?${query}#catalog` : "/#catalog";
}
