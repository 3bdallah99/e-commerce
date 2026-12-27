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
      title: "اختر الباقة",
      detail: "حدد الكمية وتأكد أن الباقة تناسب لعبتك ومنصتك.",
    },
    {
      step: "2",
      title: "أدخل معرّف حسابك",
      detail: "نشحن بطريقة رسمية وآمنة دون الحاجة لكلمة مرورك.",
    },
    {
      step: "3",
      title: "استلم خلال دقائق",
      detail: "يظهر الرصيد في لعبتك وتبدأ الشراء فوراً.",
    },
  ],
  rental: [
    {
      step: "1",
      title: "احجز المدة",
      detail: "اختر الحساب أو المكتبة وفترة الإيجار المناسبة.",
    },
    {
      step: "2",
      title: "استلم بيانات الدخول",
      detail: "تصلك بيانات الحساب وخطوات التفعيل فور إتمام الطلب.",
    },
    {
      step: "3",
      title: "العب طوال المدة",
      detail: "ضمان تشغيل كامل ودعم فني حتى نهاية الإيجار.",
    },
  ],
  game: [
    {
      step: "1",
      title: "اطلب نسختك",
      detail: "سعر واضح بعملتك دون رسوم خفية.",
    },
    {
      step: "2",
      title: "استلم المفتاح",
      detail: "مفتاح التفعيل الرسمي يصلك مباشرة بعد الدفع.",
    },
    {
      step: "3",
      title: "حمّل وابدأ",
      detail: "فعّل اللعبة على منصتك واستمتع بها فوراً.",
    },
  ],
  subscription: [
    {
      step: "1",
      title: "اختر الاشتراك",
      detail: "تأكد من المنصة والمدة المناسبة لك.",
    },
    {
      step: "2",
      title: "استلم الكود",
      detail: "رمز التفعيل الرسمي يظهر بعد تأكيد الدفع.",
    },
    {
      step: "3",
      title: "فعّل واستمتع",
      detail: "أدخل الرمز في متجر منصتك وابدأ اللعب.",
    },
  ],
};

function MetadataTiles({
  platform,
  rentalDuration,
  deliveryLabel,
}: {
  platform: string;
  rentalDuration: string | null;
  deliveryLabel: string;
}) {
  const tiles = [
    { icon: GamepadIcon, label: "المنصة", value: <BidiText text={platform} /> },
    {
      icon: ClockTimerIcon,
      label: "المدة",
      value: rentalDuration ?? "ملكية دائمة",
    },
    { icon: BoltIcon, label: "التسليم", value: deliveryLabel },
    { icon: ShieldCheckIcon, label: "الضمان", value: "ضمان تفعيل كامل" },
  ];

  return (
    <dl className="grid grid-cols-2 gap-2.5">
      {tiles.map((tile) => (
        <div key={tile.label} className="panel p-3">
          <dt className="flex items-center gap-1.5 text-[11px] text-bone/55">
            <tile.icon className="h-3.5 w-3.5 text-lilac" />
            <span>{tile.label}</span>
          </dt>
          <dd className="mt-1 text-xs font-bold text-bone">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}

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

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-5 sm:px-6 sm:py-8 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center justify-between gap-3 sm:mb-9">
        <nav
          aria-label="مسار التنقل"
          className="flex min-w-0 items-center gap-1.5 text-xs text-bone/60"
        >
          <Link href="/" className="shrink-0 hover:text-lilac">
            الرئيسية
          </Link>
          <ChevronForwardIcon className="h-3.5 w-3.5 shrink-0 text-bone/30" />
          <Link href={serviceHref} className="shrink-0 hover:text-lilac">
            {serviceLabel}
          </Link>
          <ChevronForwardIcon className="hidden h-3.5 w-3.5 shrink-0 text-bone/30 sm:block" />
          <span className="hidden truncate font-semibold text-bone sm:block">
            <BidiText text={product.name} />
          </span>
        </nav>

        <Link
          href="/#catalog"
          className="btn-ghost min-h-9 shrink-0 px-3 py-1.5 text-sm"
        >
          <ArrowBackIcon className="h-3.5 w-3.5" />
          <span>المتجر</span>
        </Link>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Desktop poster column */}
        <div className="hidden space-y-6 lg:col-span-4 lg:block">
          <div className="paper tape lg:-rotate-[1deg]">
            <ProductVisual
              name={product.name}
              serviceType={product.serviceType}
              imageUrl={product.imageUrl}
              aspect="poster"
              priority
              grayscale={product.stock <= 0}
            />
          </div>

          <MetadataTiles
            platform={product.platform}
            rentalDuration={product.rentalDuration}
            deliveryLabel={product.deliveryLabel}
          />
        </div>

        <div className="space-y-6 lg:col-span-8">
          {/* Mobile: small poster beside the title */}
          <div className="flex items-start gap-4 lg:block">
            <div className="paper tape w-28 shrink-0 -rotate-2 p-1 sm:w-36 lg:hidden">
              <ProductVisual
                name={product.name}
                serviceType={product.serviceType}
                imageUrl={product.imageUrl}
                aspect="poster"
                priority
                grayscale={product.stock <= 0}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={serviceHref}
                  className={`stamp text-sm ${getServiceBadgeStyle(serviceKey)}`}
                >
                  {getServiceBadge(serviceKey)}
                </Link>
                {product.gameTitle && (
                  <span
                    dir="ltr"
                    className="font-spray text-base tracking-wide text-lilac"
                  >
                    <BidiText text={product.gameTitle} />
                  </span>
                )}
                <StockBadge stock={product.stock} />
              </div>

              <h1 className="font-display text-2xl leading-[1.3] text-bone sm:text-4xl lg:text-5xl">
                <span className="marker">
                  <BidiText text={product.name} />
                </span>
              </h1>

              {product.description && (
                <p className="hidden max-w-2xl text-sm leading-relaxed text-bone/70 sm:block sm:text-base">
                  <BidiText text={product.description} />
                </p>
              )}
            </div>
          </div>

          <ProductActionsPanel
            productId={product.id}
            serviceType={serviceKey}
            deliveryLabel={product.deliveryLabel}
            rentalDuration={product.rentalDuration}
            stock={product.stock}
            convertedUnitMinor={convertedUnitMinor}
            currency={currency}
          />

          {product.description && (
            <p className="text-sm leading-relaxed text-bone/70 sm:hidden">
              <BidiText text={product.description} />
            </p>
          )}

          <div className="lg:hidden">
            <MetadataTiles
              platform={product.platform}
              rentalDuration={product.rentalDuration}
              deliveryLabel={product.deliveryLabel}
            />
          </div>

          {/* 3 steps */}
          <div className="space-y-3 pt-2">
            <h2 className="font-display text-2xl text-tag">كيف يصلك طلبك؟</h2>
            <ol className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
              {steps.map((s) => (
                <li
                  key={s.step}
                  className="panel flex items-start gap-3 p-3.5 sm:block sm:p-4"
                >
                  <span className="stamp inline-flex h-8 w-8 shrink-0 items-center justify-center bg-brand px-0 text-lg text-bone">
                    {s.step}
                  </span>
                  <div className="min-w-0 sm:mt-3">
                    <h3 className="text-sm font-bold text-bone">{s.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-bone/60">
                      {s.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="stitch-t mt-14 pt-10 sm:mt-20"
        >
          <div className="mb-7 flex items-end justify-between gap-3">
            <h2
              id="related-heading"
              className="font-display text-3xl text-bone sm:text-4xl"
            >
              <span className="marker">علّقنا لك غيرها</span>
            </h2>
            <Link
              href="/#catalog"
              className="shrink-0 text-sm font-semibold text-tag underline decoration-2 underline-offset-4 hover:text-lilac"
            >
              عرض الكل
            </Link>
          </div>

          <ul className="poster-grid grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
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
  );
}
