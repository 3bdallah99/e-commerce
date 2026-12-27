import { normalizeForSearch } from "@/lib/arabic";
import { getServiceLabel, isServiceType, type ServiceType } from "./categories";

export const SORT_KEYS = [
  "featured",
  "price-asc",
  "price-desc",
  "name-asc",
] as const;

export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
  featured: "الأكثر طلباً",
  "price-asc": "الأقل سعراً",
  "price-desc": "الأعلى سعراً",
  "name-asc": "الاسم (أ – ي)",
};

export const QUICK_GAME_FILTERS = [
  { key: "fortnite", label: "فورتنايت • Fortnite", match: "fortnite" },
  { key: "pubg", label: "ببجي موبايل • PUBG Mobile", match: "pubg" },
  {
    key: "mlbb",
    label: "موبايل ليجندز • Mobile Legends",
    match: "mobile legends",
  },
  { key: "playstation", label: "بلايستيشن • PS5", match: "ps5" },
  { key: "xbox", label: "إكس بوكس • Xbox", match: "xbox" },
  { key: "fc", label: "كرة القدم • EA FC", match: "fc" },
] as const;

/**
 * What customers type for games and platforms whose names we store in English.
 * `match` is looked for in the product's name, game and platform.
 */
const SEARCH_ALIASES = [
  { match: ["fortnite"], words: "فورتنايت فورت نايت فيبوكس" },
  { match: ["pubg"], words: "ببجي بوبجي موبايل" },
  { match: ["mobile legends"], words: "موبايل ليجندز ليجند جواهر" },
  { match: ["playstation", "ps5", "ps4"], words: "بلايستيشن بلاي ستيشن سوني" },
  { match: ["xbox"], words: "إكس بوكس إكسبوكس" },
  { match: ["ea sports fc"], words: "فيفا fifa كرة القدم" },
  { match: ["gta", "grand theft auto"], words: "قراند جراند جي تي ايه" },
] as const;

export type QuickGameKey = (typeof QUICK_GAME_FILTERS)[number]["key"];

export type CatalogFilters = {
  q: string;
  service: ServiceType | null;
  game: QuickGameKey | null;
  sort: SortKey;
  inStock: boolean;
};

export type FilterableProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  serviceType: string;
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

function isQuickGameKey(value: string): value is QuickGameKey {
  return QUICK_GAME_FILTERS.some((item) => item.key === value);
}

/** Validates and normalizes untrusted URL query parameters on the server. */
export function parseCatalogFilters(raw: RawSearchParams = {}): CatalogFilters {
  const q = firstString(raw.q).trim().slice(0, 80);
  const rawService = firstString(raw.service).trim().toLowerCase();
  const rawGame = firstString(raw.game).trim().toLowerCase();
  const rawSort = firstString(raw.sort).trim().toLowerCase();
  const rawStock = firstString(raw.inStock).trim().toLowerCase();

  return {
    q,
    service: isServiceType(rawService) ? rawService : null,
    game: isQuickGameKey(rawGame) ? rawGame : null,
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
): Partial<Record<ServiceType, number>> {
  const counts: Partial<Record<ServiceType, number>> = {};
  for (const item of items) {
    if (isServiceType(item.serviceType)) {
      counts[item.serviceType] = (counts[item.serviceType] ?? 0) + 1;
    }
  }
  return counts;
}

export function filterAndSortProducts<T extends FilterableProduct>(
  items: readonly T[],
  filters: CatalogFilters,
): T[] {
  const words = normalizeForSearch(filters.q).split(/\s+/).filter(Boolean);
  const gameFilter = filters.game
    ? QUICK_GAME_FILTERS.find((g) => g.key === filters.game)
    : null;

  const filtered = items.filter((item) => {
    if (filters.service && item.serviceType !== filters.service) return false;
    if (filters.inStock && item.stock <= 0) return false;

    const identity = normalizeForSearch(
      [item.name, item.gameTitle, item.platform].join(" "),
    );
    const searchable = [
      identity,
      normalizeForSearch(
        [item.description, getServiceLabel(item.serviceType), item.slug].join(
          " ",
        ),
      ),
    ].join(" ");

    if (gameFilter && !searchable.includes(gameFilter.match)) return false;
    if (words.length === 0) return true;

    const aliases = SEARCH_ALIASES.filter(({ match }) =>
      match.some((name) => identity.includes(name)),
    ).map(({ words }) => normalizeForSearch(words));
    const text = [searchable, ...aliases].join(" ");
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
