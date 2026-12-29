import Link from "next/link";
import { connection } from "next/server";
import { Fragment } from "react";
import { getStoreSettings } from "@/features/appearance/queries";
import {
  type HomeSection,
  MAX_SPOTLIGHT,
} from "@/features/appearance/settings";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { convertFromBase, formatMoney } from "@/lib/money";
import { BidiText } from "./bidi-text";
import { type Carousel3DItem, Carousel3DShowcase } from "./carousel-3d";
import { CatalogToolbar } from "./catalog-toolbar";
import { CATEGORY_COLORS, getCategoryHref } from "./categories";
import { CategoryIcon } from "./category-icons";
import { ExchangeRateNotice } from "./exchange-rate-notice";
import {
  countProductsByService,
  filterAndSortProducts,
  parseCatalogFilters,
} from "./filters";
import { HeroSpotlight, type SpotlightItem } from "./hero-spotlight";
import { ProductCard } from "./product-card";
import { listActiveProducts, listVisibleCategories } from "./queries";
import { toPlainText } from "./rich-text";

type SearchParamsPromise = Promise<
  Record<string, string | string[] | undefined>
>;

function SectionHeading({ title, text }: { title: string; text: string }) {
  if (!title && !text) return null;
  return (
    <div className="mb-6">
      {title && (
        <h2 className="font-display text-4xl text-bone sm:text-5xl">
          <span className="marker">{title}</span>
        </h2>
      )}
      {text && <p className="mt-3 max-w-xl text-sm text-bone/65">{text}</p>}
    </div>
  );
}

export async function ProductList({
  searchParams,
}: {
  searchParams?: SearchParamsPromise;
}) {
  // Stock and prices must be current, so render this per request.
  await connection();
  const [
    allProducts,
    categories,
    { currency, rate },
    { home, games, identity },
    rawParams,
  ] = await Promise.all([
    listActiveProducts(),
    listVisibleCategories(),
    getVisitorPricing(),
    getStoreSettings(),
    searchParams ?? Promise.resolve({}),
  ]);

  if (allProducts.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="panel p-12 text-center">
          <p className="font-display text-2xl text-bone">لا توجد منتجات بعد.</p>
          <p className="mt-2 text-sm text-bone/60">
            ستتوفر باقات الشحن والألعاب الرقمية قريباً.
          </p>
        </div>
      </div>
    );
  }

  const spotlightProducts = allProducts
    .filter((p) => p.featured && p.stock > 0)
    .slice(0, MAX_SPOTLIGHT);
  const effectiveSpotlights =
    spotlightProducts.length > 0 ? spotlightProducts : allProducts.slice(0, 3);

  const spotlightItems: SpotlightItem[] = effectiveSpotlights.map((item) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: toPlainText(item.description).slice(0, 240),
    category: {
      badge: item.category.badge,
      color: item.category.color,
      ctaLabel: item.category.ctaLabel,
    },
    gameTitle: item.gameTitle,
    platform: item.platform,
    deliveryLabel: item.deliveryLabel,
    rentalDuration: item.rentalDuration,
    imageUrl: item.imageUrl,
    bannerUrl: item.bannerUrl,
    displayPrice: formatMoney(convertFromBase(item.priceMinor, rate), currency),
  }));

  const carouselItems: Carousel3DItem[] = allProducts
    .slice(0, 10)
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      imageUrl: item.imageUrl,
      displayPrice: formatMoney(
        convertFromBase(item.priceMinor, rate),
        currency,
      ),
    }));

  const filters = parseCatalogFilters(
    rawParams,
    categories.map(({ slug }) => slug),
    games.list,
  );
  const serviceCounts = countProductsByService(allProducts);
  const visibleProducts = filterAndSortProducts(
    allProducts,
    filters,
    games.list,
  );

  const sections: Record<
    HomeSection["id"],
    (section: HomeSection) => React.ReactNode
  > = {
    spotlight: ({ title }) => (
      <HeroSpotlight items={spotlightItems} title={title} />
    ),

    // What we sell, as labeled stickers
    categories: ({ title, text }) => (
      <section
        aria-label={title || "أقسام المتجر"}
        className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        <SectionHeading title={title} text={text} />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={getCategoryHref(category.slug)}
              className="panel group flex flex-col items-start gap-3 p-3.5 transition-transform duration-150 hover:-translate-y-1 hover:border-lilac sm:p-4"
            >
              <span
                className={`stamp inline-flex items-center gap-1.5 px-2.5 py-1 text-base ${CATEGORY_COLORS[category.color].className}`}
              >
                <CategoryIcon name={category.icon} className="h-4 w-4" />
                <span>{category.name}</span>
              </span>
              {category.summary && (
                <p className="text-xs leading-relaxed text-bone/65 sm:text-sm">
                  <BidiText text={category.summary} />
                </p>
              )}
            </Link>
          ))}
        </div>
      </section>
    ),

    carousel: ({ title, text }) => (
      <Carousel3DShowcase items={carouselItems} title={title} text={text} />
    ),

    catalog: ({ title, text }) => (
      <section
        id="catalog"
        aria-label={title || "كل العروض"}
        className="mx-auto w-full max-w-7xl scroll-mt-28 lg:scroll-mt-48 px-3.5 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <SectionHeading title={title} text={text} />

        <CatalogToolbar
          filters={filters}
          totalActiveCount={allProducts.length}
          matchedCount={visibleProducts.length}
          serviceCounts={serviceCounts}
          categories={categories}
          games={games.list}
          searchHint={home.searchHint}
        />

        {visibleProducts.length === 0 ? (
          <div className="panel p-12 text-center">
            <p className="font-display text-2xl text-bone">
              لم نجد نتائج لهذا البحث
            </p>
            <p className="mt-2 text-sm text-bone/60">
              جرّب اسم لعبة أخرى، أو امسح الفلاتر لعرض جميع الباقات.
            </p>
            <Link
              href="/#catalog"
              scroll={false}
              className="btn-primary mt-6 px-6 py-2.5 text-lg"
            >
              عرض كل العروض
            </Link>
          </div>
        ) : (
          <ul className="poster-grid grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={currency}
                rate={rate}
              />
            ))}
          </ul>
        )}

        <ExchangeRateNotice currency={currency} />
      </section>
    ),
  };

  const visibleSections = home.sections.filter(({ hidden }) => !hidden);
  return (
    <div>
      {/* The spotlight holds the main heading of the page. */}
      {!visibleSections.some(({ id }) => id === "spotlight") && (
        <h1 className="sr-only">{identity.name}</h1>
      )}
      {visibleSections.map((section) => (
        <Fragment key={section.id}>{sections[section.id](section)}</Fragment>
      ))}
    </div>
  );
}
