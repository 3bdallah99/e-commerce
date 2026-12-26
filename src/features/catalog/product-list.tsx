import Link from "next/link";
import { connection } from "next/server";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { convertFromBase, formatMoney } from "@/lib/money";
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
    title: "شحن فوري لعملات الألعاب",
    detail: "V-Bucks وعملات الألعاب التنافسية تُشحن لحسابك خلال دقائق.",
    href: "/?service=topup#catalog",
    color: "text-sky-400 bg-sky-500/10 border-sky-400/20",
  },
  {
    icon: GamepadIcon,
    title: "ألعاب رقمية أصلية",
    detail: "أحدث ألعاب الحاسوب وبلايستيشن وإكس بوكس بتسليم رقمي مباشر.",
    href: "/?service=game#catalog",
    color: "text-indigo-400 bg-indigo-500/10 border-indigo-400/20",
  },
  {
    icon: ClockTimerIcon,
    title: "تأجير حسابات نادرة ومكتبات",
    detail:
      "استأجر حسابات سكنات نادرة أو مكتبات ألعاب كاملة بمرونة يومية وشهرية.",
    href: "/?service=rental#catalog",
    color: "text-amber-400 bg-amber-500/10 border-amber-400/20",
  },
  {
    icon: ShieldCheckIcon,
    title: "اشتراكات وبطاقات رسمية",
    detail: "اشتراكات Game Pass و PlayStation Plus مضمونة التفعيل الفوري.",
    href: "/?service=subscription#catalog",
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-400/20",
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
        <div className="rounded-3xl border border-white/10 bg-[#12141e] p-12 text-center">
          <p className="text-lg font-bold text-white">لا توجد منتجات بعد.</p>
          <p className="mt-2 text-sm text-slate-400">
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

  const filters = parseCatalogFilters(rawParams);
  const serviceCounts = countProductsByService(allProducts);
  const visibleProducts = filterAndSortProducts(allProducts, filters);

  return (
    <div>
      {/* Cinematic Epic-Games-style Hero Spotlight */}
      <HeroSpotlight items={spotlightItems} />

      {/* 4 Quick Service Pillars */}
      <section
        aria-label="خدمات المتجر"
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_HIGHLIGHTS.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group flex items-start gap-3.5 rounded-2xl border border-white/[0.07] bg-[#12141e]/75 p-4 transition-all hover:border-white/20 hover:bg-[#161926]"
            >
              <div className={`rounded-xl border p-2.5 ${item.color}`}>
                <item.icon className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-white transition-colors group-hover:text-blue-300">
                  {item.title}
                </h2>
                <p className="text-xs leading-relaxed text-slate-400">
                  {item.detail}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Main Storefront Catalog Section */}
      <section
        id="catalog"
        aria-labelledby="catalog-heading"
        className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="catalog-heading"
              className="text-2xl font-black tracking-tight text-white sm:text-3xl"
            >
              استكشف الألعاب والباقات
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              اختر بين شحن العملات الفوري، شراء الألعاب الكاملة، أو استئجار
              الحسابات الجاهزة
            </p>
          </div>
        </div>

        <CatalogToolbar
          filters={filters}
          totalActiveCount={allProducts.length}
          matchedCount={visibleProducts.length}
          serviceCounts={serviceCounts}
        />

        {visibleProducts.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#12141e] p-12 text-center">
            <p className="text-lg font-extrabold text-white">
              لا توجد عروض مطابقة لبحثك الحالي
            </p>
            <p className="mt-2 text-sm text-slate-400">
              جرّب البحث باسم لعبة أخرى أو مسح الفلاتر لعرض كافة الباقات.
            </p>
            <Link
              href="/#catalog"
              scroll={false}
              className="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-500"
            >
              عرض جميع العروض
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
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
