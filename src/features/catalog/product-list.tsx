import Link from "next/link";
import { connection } from "next/server";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { convertFromBase, formatMoney } from "@/lib/money";
import { type Carousel3DItem, Carousel3DShowcase } from "./carousel-3d";
import { CatalogToolbar } from "./catalog-toolbar";
import { ExchangeRateNotice } from "./exchange-rate-notice";
import {
  countProductsByService,
  filterAndSortProducts,
  parseCatalogFilters,
} from "./filters";
import { HeroSpotlight, type SpotlightItem } from "./hero-spotlight";
import {
  BoltIcon,
  ClockTimerIcon,
  GamepadIcon,
  ShieldCheckIcon,
} from "./icons";
import { ProductCard } from "./product-card";
import { listActiveProducts } from "./queries";

type SearchParamsPromise = Promise<
  Record<string, string | string[] | undefined>
>;

const SERVICE_HIGHLIGHTS = [
  {
    icon: BoltIcon,
    title: "شحن فوري",
    detail: "V-Bucks وجواهر موبايل ليجندز تصل حسابك خلال دقائق.",
    href: "/?service=topup#catalog",
    tone: "bg-brand text-bone",
  },
  {
    icon: GamepadIcon,
    title: "ألعاب رقمية",
    detail: "ألعاب بلايستيشن وإكس بوكس بتسليم رقمي مباشر.",
    href: "/?service=game#catalog",
    tone: "bg-bone text-ink",
  },
  {
    icon: ClockTimerIcon,
    title: "تأجير حسابات",
    detail: "حسابات نادرة ومكتبات ألعاب بإيجار يومي وشهري.",
    href: "/?service=rental#catalog",
    tone: "bg-tag text-ink",
  },
  {
    icon: ShieldCheckIcon,
    title: "اشتراكات وبطاقات",
    detail: "Game Pass و PlayStation Plus بتفعيل رسمي فوري.",
    href: "/?service=subscription#catalog",
    tone: "bg-lilac text-ink",
  },
];

export async function ProductList({
  searchParams,
}: {
  searchParams?: SearchParamsPromise;
}) {
  // Stock and prices must be current, so render this per request.
  await connection();
  const [allProducts, { currency, rate }, rawParams] = await Promise.all([
    listActiveProducts(),
    getVisitorPricing(),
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
    .slice(0, 4);
  const effectiveSpotlights =
    spotlightProducts.length > 0 ? spotlightProducts : allProducts.slice(0, 3);

  const spotlightItems: SpotlightItem[] = effectiveSpotlights.map((item) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    serviceType: item.serviceType,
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

  const filters = parseCatalogFilters(rawParams);
  const serviceCounts = countProductsByService(allProducts);
  const visibleProducts = filterAndSortProducts(allProducts, filters);

  return (
    <div>
      <HeroSpotlight items={spotlightItems} />

      {/* Four things we do, as labeled stickers */}
      <section
        aria-label="خدمات المتجر"
        className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {SERVICE_HIGHLIGHTS.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="panel group flex flex-col items-start gap-3 p-3.5 transition-transform duration-150 hover:-translate-y-1 hover:border-lilac sm:p-4"
            >
              <span
                className={`stamp inline-flex items-center gap-1.5 px-2.5 py-1 text-base ${item.tone}`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.title}</span>
              </span>
              <p className="text-xs leading-relaxed text-bone/65 sm:text-sm">
                {item.detail}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <Carousel3DShowcase items={carouselItems} />

      <section
        id="catalog"
        aria-labelledby="catalog-heading"
        className="mx-auto w-full max-w-7xl scroll-mt-28 lg:scroll-mt-48 px-3.5 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div className="mb-6">
          <h2
            id="catalog-heading"
            className="font-display text-4xl text-bone sm:text-5xl"
          >
            <span className="marker">تصفّح جميع العروض</span>
          </h2>
          <p className="mt-3 max-w-xl text-sm text-bone/65">
            شحن العملات، الألعاب الكاملة، وتأجير الحسابات. اختر ما يناسبك وأضفه
            إلى سلتك.
          </p>
        </div>

        <CatalogToolbar
          filters={filters}
          totalActiveCount={allProducts.length}
          matchedCount={visibleProducts.length}
          serviceCounts={serviceCounts}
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
    </div>
  );
}
