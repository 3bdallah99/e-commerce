import Link from "next/link";
import { type Currency, convertFromBase, formatMoney } from "@/lib/money";
import { BidiText } from "./bidi-text";
import { getServiceBadge, getServiceBadgeStyle } from "./categories";
import { ClockTimerIcon } from "./icons";
import { ProductVisual } from "./product-visual";
import type { CatalogProduct } from "./queries";
import { StockBadge } from "./stock-badge";

/** Polaroid-style poster. Tilt and hover motion come from `.poster-grid` in globals.css. */
export function ProductCard({
  product,
  currency,
  rate,
}: {
  product: CatalogProduct;
  currency: Currency;
  rate: number;
}) {
  const displayPrice = formatMoney(
    convertFromBase(product.priceMinor, rate),
    currency,
  );
  const outOfStock = product.stock <= 0;

  return (
    <li className="group flex">
      <Link
        href={`/products/${product.slug}`}
        className="flex w-full flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-lilac"
      >
        <div className="paper tape flex flex-1 flex-col p-1.5 sm:p-2">
          <div className="relative">
            <ProductVisual
              name={product.name}
              serviceType={product.serviceType}
              imageUrl={product.imageUrl}
              aspect="poster"
              grayscale={outOfStock}
            />

            <div
              aria-hidden="true"
              className="halftone pointer-events-none absolute inset-0 opacity-25 mix-blend-multiply"
            />

            <div className="absolute top-2 start-2 end-2 flex items-start justify-between gap-1">
              <span
                className={`stamp text-xs sm:text-sm ${getServiceBadgeStyle(product.serviceType)}`}
              >
                {getServiceBadge(product.serviceType)}
              </span>

              {product.rentalDuration && (
                <span className="stamp inline-flex rotate-2 items-center gap-1 bg-ink text-[11px] text-bone sm:text-xs">
                  <ClockTimerIcon className="h-3 w-3" />
                  <span>{product.rentalDuration}</span>
                </span>
              )}
            </div>

            {outOfStock && (
              <span className="stamp absolute top-1/2 start-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 border-2 border-hot bg-ink/85 px-3 text-xl text-hot sm:text-2xl">
                نفدت الكمية
              </span>
            )}

            <span className="price-tag absolute -bottom-3 end-1 z-10 text-lg sm:text-xl">
              {displayPrice}
            </span>
          </div>

          <div className="mt-5 flex flex-1 flex-col gap-1 px-1 pb-1.5">
            <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-semibold text-ink/60">
              {product.gameTitle && (
                <span dir="ltr" className="font-spray tracking-wide text-brand">
                  <BidiText text={product.gameTitle} />
                </span>
              )}
              <span className="truncate">
                <BidiText text={product.platform} />
              </span>
            </div>

            <h3 className="line-clamp-2 text-[13px] font-bold leading-snug text-ink sm:text-[15px]">
              <BidiText text={product.name} />
            </h3>

            {!outOfStock && (
              <div className="mt-auto pt-1">
                <StockBadge stock={product.stock} compact />
              </div>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}
