import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { convertFromBase } from "@/lib/money";
import { BidiText } from "./bidi-text";
import { getCategoryHref } from "./categories";
import { CategoryBadge } from "./category-badge";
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
import { ProductGallery } from "./product-gallery";
import { ProductVisual } from "./product-visual";
import {
  type CatalogProduct,
  getActiveProductBySlug,
  listRelatedProducts,
} from "./queries";
import { parseRichText } from "./rich-text";
import { RichTextView } from "./rich-text-view";
import { StockBadge } from "./stock-badge";

function MetadataTiles({ product }: { product: CatalogProduct }) {
  // Something rented or subscribed to is never owned for good.
  const ownedForGood = product.category.saleKind === "permanent";
  const tiles = [
    {
      icon: GamepadIcon,
      label: "المنصة",
      value: product.platform && <BidiText text={product.platform} />,
    },
    {
      icon: ClockTimerIcon,
      label: "المدة",
      value: product.rentalDuration ?? (ownedForGood && "ملكية دائمة"),
    },
    { icon: BoltIcon, label: "التسليم", value: product.deliveryLabel },
    { icon: ShieldCheckIcon, label: "الضمان", value: product.warranty },
  ].filter((tile) => tile.value);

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

  const product = await getActiveProductBySlug(slug);
  if (!product) notFound();
  return <ProductContent product={product} />;
}

/** The product page itself, also used to preview a product before it is out. */
export async function ProductContent({
  product,
  preview = false,
}: {
  product: CatalogProduct;
  preview?: boolean;
}) {
  const { currency, rate } = await getVisitorPricing();
  const relatedProducts = await listRelatedProducts(
    product.id,
    product.serviceType,
    product.gameTitle,
    4,
  );

  const convertedUnitMinor = convertFromBase(product.priceMinor, rate);
  const { category } = product;
  const steps =
    product.deliverySteps.length > 0
      ? product.deliverySteps
      : category.deliverySteps;
  const images = [product.imageUrl, ...product.extraImages].filter(
    (url) => url !== null,
  );
  // A short description stays beside the title. One with headings, lists or
  // several paragraphs gets a place of its own further down.
  const blocks = parseRichText(product.description);
  const shortDescription =
    blocks.length === 1 && blocks[0].type === "paragraph";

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
          <Link
            href={getCategoryHref(category.slug)}
            className="shrink-0 hover:text-lilac"
          >
            {category.name}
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
        <div className="hidden min-w-0 space-y-6 lg:col-span-4 lg:block">
          <div className="paper tape lg:-rotate-[1deg]">
            <ProductGallery
              name={product.name}
              categoryName={category.name}
              images={images}
              grayscale={product.stock <= 0}
            />
          </div>

          <MetadataTiles product={product} />
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* Mobile: small poster beside the title */}
          <div className="flex items-start gap-4 lg:block">
            <div className="paper tape w-28 shrink-0 -rotate-2 p-1 sm:w-36 lg:hidden">
              <ProductVisual
                name={product.name}
                categoryName={category.name}
                imageUrl={product.imageUrl}
                aspect="poster"
                sizes="144px"
                priority
                grayscale={product.stock <= 0}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={getCategoryHref(category.slug)}>
                  <CategoryBadge
                    badge={category.badge}
                    color={category.color}
                    className="text-sm"
                  />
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

              {shortDescription && (
                <div className="hidden max-w-2xl sm:block">
                  <RichTextView text={product.description} />
                </div>
              )}
            </div>
          </div>

          {/* Phones have no room beside the title, so more photos swipe here. */}
          {images.length > 1 && (
            <ul
              aria-label="صور المنتج"
              className="no-scrollbar flex snap-x gap-3 overflow-x-auto lg:hidden"
            >
              {images.map((url, index) => (
                <li
                  key={url}
                  className="aspect-[3/4] w-44 shrink-0 snap-start overflow-hidden rounded-lg bg-ink-3"
                >
                  {/* biome-ignore lint/performance/noImgElement: already resized on upload */}
                  <img
                    src={url}
                    alt={`${product.name} — صورة ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </li>
              ))}
            </ul>
          )}

          <ProductActionsPanel
            productId={product.id}
            ctaLabel={category.ctaLabel}
            deliveryLabel={product.deliveryLabel}
            rentalDuration={product.rentalDuration}
            stock={product.stock}
            convertedUnitMinor={convertedUnitMinor}
            currency={currency}
            preview={preview}
          />

          {shortDescription && (
            <div className="sm:hidden">
              <RichTextView text={product.description} />
            </div>
          )}

          {!shortDescription && blocks.length > 0 && (
            <section aria-labelledby="description-heading">
              <h2
                id="description-heading"
                className="mb-3 font-display text-2xl text-tag"
              >
                تفاصيل المنتج
              </h2>
              <RichTextView text={product.description} />
            </section>
          )}

          {product.specs.length > 0 && (
            <section aria-labelledby="specs-heading">
              <h2
                id="specs-heading"
                className="mb-3 font-display text-2xl text-tag"
              >
                معلومات المنتج
              </h2>
              <dl className="panel divide-y divide-bone/10 px-4 text-sm">
                {product.specs.map((spec, index) => (
                  <div
                    // biome-ignore lint/suspicious/noArrayIndexKey: two facts may share a name
                    key={index}
                    className="grid grid-cols-[2fr_3fr] gap-3 py-2.5"
                  >
                    <dt className="text-bone/60">
                      <BidiText text={spec.label} />
                    </dt>
                    <dd className="break-words font-bold">
                      <BidiText text={spec.value} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <div className="lg:hidden">
            <MetadataTiles product={product} />
          </div>

          {steps.length > 0 && (
            <div className="space-y-3 pt-2">
              <h2 className="font-display text-2xl text-tag">كيف يصلك طلبك؟</h2>
              <ol className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
                {steps.map((s, index) => (
                  <li
                    // biome-ignore lint/suspicious/noArrayIndexKey: steps are known by their number
                    key={index}
                    className="panel flex items-start gap-3 p-3.5 sm:block sm:p-4"
                  >
                    <span className="stamp inline-flex h-8 w-8 shrink-0 items-center justify-center bg-brand px-0 text-lg text-bone">
                      {index + 1}
                    </span>
                    <div className="min-w-0 sm:mt-3">
                      <h3 className="text-sm font-bold text-bone">{s.title}</h3>
                      {s.detail && (
                        <p className="mt-1 text-xs leading-relaxed text-bone/60">
                          {s.detail}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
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
