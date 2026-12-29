import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, type Game } from "@/features/appearance/settings";
import {
  buildCatalogHref,
  countProductsByService,
  type FilterableProduct,
  filterAndSortProducts,
  hasActiveFilters,
  parseCatalogFilters,
} from "./filters";

const GAMES = DEFAULT_SETTINGS.games.list;
const CATEGORY_SLUGS = ["topup", "rental", "game"];
const topup = { name: "شحن العملات" };
const rental = { name: "تأجير الحسابات" };
const game = { name: "ألعاب رقمية" };

const sampleCatalog: FilterableProduct[] = [
  {
    id: "1",
    slug: "fortnite-vbucks-13500",
    name: "شحن 13500 عملة V-Bucks فورتنايت",
    description: "باقة شحن فوري رسمية",
    serviceType: "topup",
    category: topup,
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
    category: rental,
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
    category: rental,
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
    category: game,
    gameTitle: "EA Sports FC",
    platform: "PS5 / PC",
    priceMinor: 21900,
    stock: 20,
    featured: false,
  },
];

describe("parseCatalogFilters", () => {
  it("falls back safely when query params are invalid or untrusted", () => {
    const parsed = parseCatalogFilters(
      {
        q: "   فورتنايت   ",
        service: "invalid-service",
        game: "unknown-game",
        sort: "random-order",
        inStock: "nope",
      },
      CATEGORY_SLUGS,
      GAMES,
    );

    expect(parsed).toEqual({
      q: "فورتنايت",
      service: null,
      game: null,
      sort: "featured",
      inStock: false,
    });
  });

  it("accepts valid service, quick game, sort, and stock flags", () => {
    const parsed = parseCatalogFilters(
      {
        q: ["V-Bucks", "PS5"],
        service: "RENTAL",
        game: "FORTNITE",
        sort: "price-asc",
        inStock: "1",
      },
      CATEGORY_SLUGS,
      GAMES,
    );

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
  it("shows everything for a category that is hidden or gone", () => {
    const filters = parseCatalogFilters({ service: "rental" }, ["topup"]);
    expect(filterAndSortProducts(sampleCatalog, filters)).toHaveLength(4);
  });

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
      parseCatalogFilters({ service: "rental", inStock: "1" }, CATEGORY_SLUGS),
    );
    expect(result.map((p) => p.slug)).toEqual(["fortnite-vip-rental"]);
  });

  it("filters across both top-ups and rentals when selecting a quick game chip", () => {
    const fortniteItems = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({ game: "fortnite" }, [], GAMES),
      GAMES,
    );
    expect(fortniteItems.map((p) => p.slug)).toEqual([
      "fortnite-vbucks-13500",
      "fortnite-vip-rental",
    ]);
  });

  it.each(["EA SPORTS FC 25", "EA FC 26", "FC 27"])(
    "finds %s under the football button and by its Arabic name",
    (gameTitle) => {
      const catalog = [
        { ...sampleCatalog[3], name: "نقاط اللعبة", gameTitle },
        sampleCatalog[0],
      ];
      for (const raw of [{ game: "fc" }, { q: "كرة القدم" }]) {
        const filters = parseCatalogFilters(raw, [], GAMES);
        expect(filterAndSortProducts(catalog, filters, GAMES)).toEqual([
          catalog[0],
        ]);
      }
    },
  );

  it("finds a game the admin added, by any of its names", () => {
    const added: Game = {
      key: "steam",
      label: "ستيم • Steam",
      match: ["valve", "STEAM"],
      words: "بخار",
      hidden: false,
    };
    const games = [...GAMES, added];
    const find = (raw: Record<string, string>) =>
      filterAndSortProducts(
        sampleCatalog,
        parseCatalogFilters(raw, [], games),
        games,
      ).map(({ slug }) => slug);

    expect(find({ game: "steam" })).toEqual(["steam-rental-14d"]);
    expect(find({ q: "بخار" })).toEqual(["steam-rental-14d"]);
    expect(find({ q: "ستيم" })).toEqual(["steam-rental-14d"]);
  });

  it("keeps a game without a button for searching only", () => {
    const games = GAMES.map((game) => ({ ...game, hidden: true }));
    expect(
      parseCatalogFilters({ game: "fortnite" }, [], games).game,
    ).toBeNull();
    const filters = parseCatalogFilters({ q: "فيبوكس" }, [], games);
    expect(filterAndSortProducts(sampleCatalog, filters, games)).toHaveLength(
      2,
    );
  });

  it.each([
    ["فورت نايت", ["fortnite-vbucks-13500", "fortnite-vip-rental"]],
    ["١٣٥٠٠", ["fortnite-vbucks-13500"]],
    ["Fortnite 13500", ["fortnite-vbucks-13500"]],
    ["تاجير الحسابات", ["fortnite-vip-rental", "steam-rental-14d"]],
    ["zzz", []],
  ])("finds %j however the customer spells it", (q, slugs) => {
    const found = filterAndSortProducts(
      sampleCatalog,
      parseCatalogFilters({ q }),
      GAMES,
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
