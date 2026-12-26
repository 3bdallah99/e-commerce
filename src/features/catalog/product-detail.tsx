import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { convertFromBase } from "@/lib/money";
import { BidiText } from "./bidi-text";
import {
  getServiceBadge,
  getServiceBadgeStyle,
  getServiceLabel,
  isServiceType,
  type ServiceType,
} from "./categories";
import { ExchangeRateNotice } from "./exchange-rate-notice";
import {
  ArrowBackIcon,
  BoltIcon,
  ChevronForwardIcon,
  ClockTimerIcon,
  GamepadIcon,
  ShieldCheckIcon,
} from "./icons";
import { ProductActionsPanel } from "./product-actions-panel";
import { ProductCard } from "./product-card";
import { ProductVisual } from "./product-visual";
import { getActiveProductBySlug, listRelatedProducts } from "./queries";
import { StockBadge } from "./stock-badge";

const DELIVERY_STEPS_BY_TYPE: Record<
  ServiceType,
  readonly { step: string; title: string; detail: string }[]
> = {
  topup: [
    {
      step: "1",
      title: "اختر حزمة العملات",
      detail: "حدد الكمية المطلوبة وتأكد من توافق المنصة المرتبطة بحسابك.",
    },
    {
      step: "2",
      title: "تنفيذ الشحن الرسمي الآمن",
      detail: "يتم شحن الرصيد بطرق رسمية آمنة 100% دون أي خطر على حسابك.",
    },
    {
      step: "3",
      title: "استلام فوري داخل اللعبة",
      detail: "تظهر العملات في حسابك خلال دقائق لتشتري السكنات والمواسم فوراً.",
    },
  ],
  rental: [
    {
      step: "1",
      title: "احجز الحساب للمدة المحددة",
      detail: "اختر الحساب النادر أو مكتبة الألعاب الجاهزة بالمدة التي تناسبك.",
    },
    {
      step: "2",
      title: "استلم بيانات الدخول فوراً",
      detail:
        "تصل إليك بيانات الحساب وإرشادات التفعيل المبسطة فور إتمام الطلب.",
    },
    {
      step: "3",
      title: "استمتع طوال فترة الإيجار",
      detail: "ضمان تشغيل كامل طوال مدة الإيجار مع دعم فني مخصص لك.",
    },
  ],
  game: [
    {
      step: "1",
      title: "اطلب نسختك الرقمية",
      detail: "سعر واضح بعملتك المحلية دون أي رسوم خفية.",
    },
    {
      step: "2",
      title: "تسليم رقمي مباشر",
      detail: "استلم مفتاح التفعيل الرسمي أو بيانات النسخة الرقمية فوراً.",
    },
    {
      step: "3",
      title: "حمّل اللعبة وابدأ اللعب",
      detail: "فعّل اللعبة على منصتك واستمتع بالطور الفردي والأونلاين.",
    },
  ],
  subscription: [
    {
      step: "1",
      title: "اختر باقة الاشتراك",
      detail: "تأكد من توافق المنصة والمدة الزمنية للبطاقة أو الاشتراك.",
    },
    {
      step: "2",
      title: "استلم الكود الرقمي فوراً",
      detail: "يظهر رمز التفعيل الرسمي مباشرة بعد تأكيد عملية الدفع.",
    },
    {
      step: "3",
      title: "وصول فوري لمئات الألعاب",
      detail: "أدخل الرمز في متجر منصتك واستمتع بالمكتبة واللعب الجماعي.",
    },
  ],
};

export async function ProductDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;

  const [product, { currency, rate }] = await Promise.all([
    getActiveProductBySlug(slug),
    getVisitorPricing(),
  ]);

  if (!product) notFound();

  const relatedProducts = await listRelatedProducts(
    product.id,
    product.serviceType,
    product.gameTitle,
    4,
  );

  const convertedUnitMinor = convertFromBase(product.priceMinor, rate);
  const serviceKey: ServiceType = isServiceType(product.serviceType)
    ? product.serviceType
    : "game";
  const serviceLabel = getServiceLabel(serviceKey);
  const serviceHref = `/?service=${serviceKey}#catalog`;
  const steps = DELIVERY_STEPS_BY_TYPE[serviceKey];
  const backdropImage = product.bannerUrl ?? product.imageUrl;

  return (
    <div className="relative overflow-hidden">
      {/* Subtle PlayStation/Epic-style blurred atmospheric backdrop */}
      {backdropImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden"
        >
          {/* biome-ignore lint/performance/noImgElement: Decorative blurred ambient backdrop */}
          <img
            src={backdropImage}
            alt=""
            className="h-full w-full scale-110 object-cover opacity-20 blur-3xl"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090a0f]/40 via-[#090a0f]/85 to-[#090a0f]" />
        </div>
      )}

      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb & Back link */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="مسار التنقل"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400"
          >
            <Link href="/" className="transition-colors hover:text-white">
              الرئيسية
            </Link>
            <ChevronForwardIcon className="h-3.5 w-3.5 text-slate-600" />
            <Link
              href={serviceHref}
              className="transition-colors hover:text-white"
            >
              {serviceLabel}
            </Link>
            <ChevronForwardIcon className="h-3.5 w-3.5 text-slate-600" />
            <span className="font-semibold text-slate-200">
              <BidiText text={product.name} />
            </span>
          </nav>

          <Link
            href="/#catalog"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-white/25 hover:text-white"
          >
            <ArrowBackIcon className="h-3.5 w-3.5" />
            <span>العودة إلى المتجر</span>
          </Link>
        </div>

        {/* Main 2-Column Showcase */}
        <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Tall 3:4 Poster & Compact Specs Column (4 cols) */}
          <div className="space-y-4 lg:col-span-4">
            <div className="group overflow-hidden rounded-3xl border border-white/15 bg-[#12141e] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)]">
              <ProductVisual
                name={product.name}
                serviceType={product.serviceType}
                imageUrl={product.imageUrl}
                aspect="poster"
                priority
              />
            </div>

            {/* Compact 2x2 Digital Metadata Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl border border-white/[0.08] bg-[#12141e]/90 p-3.5">
                <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <GamepadIcon className="h-3.5 w-3.5 text-blue-400" />
                  <span>المنصة</span>
                </span>
                <p className="mt-1 text-xs font-bold text-white">
                  <BidiText text={product.platform} />
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#12141e]/90 p-3.5">
                <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <ClockTimerIcon className="h-3.5 w-3.5 text-amber-400" />
                  <span>الصلاحية / المدة</span>
                </span>
                <p className="mt-1 text-xs font-bold text-white">
                  {product.rentalDuration ?? "ملكية دائمة"}
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#12141e]/90 p-3.5">
                <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <BoltIcon className="h-3.5 w-3.5 text-emerald-400" />
                  <span>طريقة التسليم</span>
                </span>
                <p className="mt-1 text-xs font-bold text-white">
                  {product.deliveryLabel}
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#12141e]/90 p-3.5">
                <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <ShieldCheckIcon className="h-3.5 w-3.5 text-indigo-400" />
                  <span>الضمان</span>
                </span>
                <p className="mt-1 text-xs font-bold text-white">
                  ضمان تفعيل كامل
                </p>
              </div>
            </div>
          </div>

          {/* Info, Purchase Dock & Delivery Guide Column (8 cols) */}
          <div className="space-y-7 lg:col-span-8">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={serviceHref}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-opacity hover:opacity-90 ${getServiceBadgeStyle(serviceKey)}`}
                >
                  {getServiceBadge(serviceKey)}
                </Link>

                {product.gameTitle && (
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-200">
                    <BidiText text={product.gameTitle} />
                  </span>
                )}

                <StockBadge stock={product.stock} />
              </div>

              <h1 className="text-2xl font-black leading-snug tracking-tight text-white sm:text-4xl">
                <BidiText text={product.name} />
              </h1>

              {product.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  <BidiText text={product.description} />
                </p>
              )}
            </div>

            {/* Unified Purchase / Rental Glass Dock */}
            <ProductActionsPanel
              serviceType={serviceKey}
              deliveryLabel={product.deliveryLabel}
              rentalDuration={product.rentalDuration}
              stock={product.stock}
              convertedUnitMinor={convertedUnitMinor}
              currency={currency}
            />

            {/* Tailored 3-Step Delivery / Rental Timeline */}
            <div className="space-y-3 pt-2">
              <h2 className="text-sm font-bold text-white">
                كيف تستلم طلبك وتبدأ اللعب؟
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {steps.map((s) => (
                  <div
                    key={s.step}
                    className="rounded-2xl border border-white/[0.07] bg-[#12141e]/80 p-4"
                  >
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20 font-mono text-xs font-bold text-blue-300 ring-1 ring-blue-400/30">
                      {s.step}
                    </span>
                    <h3 className="mt-2.5 text-xs font-bold text-white sm:text-sm">
                      {s.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {s.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Related Offers (4-column Portrait Poster Row) */}
        {relatedProducts.length > 0 && (
          <section
            aria-labelledby="related-heading"
            className="mt-16 border-t border-white/[0.07] pt-12"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2
                  id="related-heading"
                  className="text-xl font-black text-white sm:text-2xl"
                >
                  عروض مشابهة قد تعجبك
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  باقات شحن وألعاب وحسابات جاهزة للتسليم الفوري
                </p>
              </div>
              <Link
                href="/#catalog"
                className="text-xs font-bold text-blue-400 hover:text-blue-300"
              >
                عرض المتجر كاملاً
              </Link>
            </div>

            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
              {relatedProducts.map((related) => (
                <ProductCard
                  key={related.id}
                  product={related}
                  currency={currency}
                  rate={rate}
                />
              ))}
            </ul>
          </section>
        )}

        <ExchangeRateNotice currency={currency} />
      </div>
    </div>
  );
}
