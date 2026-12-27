import { describe, expect, it } from "vitest";
import {
  buildCatalogHref,
  countProductsByService,
  type FilterableProduct,
  filterAndSortProducts,
  hasActiveFilters,
  parseCatalogFilters,
} from "./filters";

const sampleCatalog: FilterableProduct[] = [
  {
    id: "1",
    slug: "fortnite-vbucks-13500",
    name: "شحن 13500 عملة V-Bucks فورتنايت",
    description: "باقة شحن فوري رسمية",
    serviceType: "topup",
    gameTitle: "Fortnite",
    platform: "جميع المنصات",
    priceMinor: 31900,
    stock: 35,
    featured: true,
  },
  {
    id: "2",
    slug: "steam-rental-14d",
    name: "تأجير حساب Steam شامل",
    description: "مكتبة ألعاب حاسوب لمدة أسبوعين",
    serviceType: "rental",
    gameTitle: "Steam",
    platform: "PC / Steam",
    priceMinor: 7900,
    stock: 0,
    featured: false,
  },
  {
    id: "3",
    slug: "fortnite-vip-rental",
    name: "تأجير حساب فورتنايت نادر",
    description: "سكنات نادرة لمدة 7 أيام",
    serviceType: "rental",
    gameTitle: "Fortnite",
    platform: "PC / PS5 / Xbox",
    priceMinor: 6900,
    stock: 3,
    featured: true,
  },
  {
    id: "4",
    slug: "ea-sports-fc",
    name: "لعبة EA Sports FC الكاملة",
    description: "نسخة رقمية كاملة",
    serviceType: "game",
    gameTitle: "EA Sports FC",
    platform: "PS5 / PC",
    priceMinor: 21900,
    stock: 20,
    featured: false,
  },
];

describe("parseCatalogFilters", () => {
  it("falls back safely when query params are invalid or untrusted", () => {
    const parsed = parseCatalogFilters({
      q: "   فورتنايت   ",
      service: "invalid-service",
      game: "unknown-game",
      sort: "random-order",
      inStock: "nope",
    });

    expect(parsed).toEqual({
      q: "فورتنايت",
      service: null,
      game: null,
      sort: "featured",
      inStock: false,
    });
  });

  it("accepts valid service, quick game, sort, and stock flags", () => {
    const parsed = parseCatalogFilters({
      q: ["V-Bucks", "PS5"],
      service: "RENTAL",
      game: "FORTNITE",
      sort: "price-asc",
      inStock: "1",
    });

    expect(parsed).toEqual({
      q: "V-Bucks",
      service: "rental",
      game: "fortnite",
      sort: "price-asc",
      inStock: true,
    });
    expect(hasActiveFilters(parsed)).toBe(true);
  });
});

describe("filterAndSortProducts", () => {
  it("places available featured items first and out-of-stock items last in featured sort", () => {
    const result = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({}),
    );
    expect(result.at(-1)?.slug).toBe("steam-rental-14d");
    expect(result[0]?.featured).toBe(true);
  });

  it("filters by serviceType and excludes zero-stock offers when inStock is enabled", () => {
    const result = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({ service: "rental", inStock: "1" }),
    );
    expect(result.map((p) => p.slug)).toEqual(["fortnite-vip-rental"]);
  });

  it("filters across both top-ups and rentals when selecting a quick game chip", () => {
    const fortniteItems = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({ game: "fortnite" }),
    );
    expect(fortniteItems.map((p) => p.slug)).toEqual([
      "fortnite-vbucks-13500",
      "fortnite-vip-rental",
    ]);
  });

  it.each([
    ["فورت نايت", ["fortnite-vbucks-13500", "fortnite-vip-rental"]],
    ["١٣٥٠٠", ["fortnite-vbucks-13500"]],
    ["Fortnite 13500", ["fortnite-vbucks-13500"]],
    ["zzz", []],
  ])("finds %j however the customer spells it", (q, slugs) => {
    const found = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({ q }),
    );
    expect(found.map((product) => product.slug)).toEqual(slugs);
  });

  it("sorts accurately by integer minor units ascending and descending", () => {
    const asc = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({ sort: "price-asc" }),
    );
    expect(asc.map((p) => p.priceMinor)).toEqual([6900, 7900, 21900, 31900]);

    const desc = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({ sort: "price-desc" }),
    );
    expect(desc.map((p) => p.priceMinor)).toEqual([31900, 21900, 7900, 6900]);
  });
});

describe("countProductsByService & buildCatalogHref", () => {
  it("tallies active items per digital service type", () => {
    expect(countProductsByService(sampleCatalog)).toEqual({
      topup: 1,
      rental: 2,
      game: 1,
    });
  });

  it("omits default filter values from generated URLs", () => {
    const base = parseCatalogFilters({});
    expect(buildCatalogHref(base, {})).toBe("/#catalog");
    expect(
      buildCatalogHref(base, {
        service: "topup",
        game: "fortnite",
        sort: "price-asc",
      }),
    ).toBe("/?service=topup&game=fortnite&sort=price-asc#catalog");
  });
});
