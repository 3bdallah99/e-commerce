import Link from "next/link";
import { type Currency, convertFromBase, formatMoney } from "@/lib/money";
import { BidiText } from "./bidi-text";
import { getServiceBadge, getServiceBadgeStyle } from "./categories";
import { BoltIcon, ClockTimerIcon } from "./icons";
import { ProductVisual } from "./product-visual";
import type { CatalogProduct } from "./queries";
import { StockBadge } from "./stock-badge";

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
        className={`flex w-full flex-col focus:outline-none ${
          outOfStock ? "opacity-75" : ""
        }`}
      >
        {/* Tall 3:4 Portrait Game Poster (Epic Games / PlayStation Store style) */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#12141e] shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)] transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-white/25 group-hover:shadow-[0_24px_48px_-14px_rgba(37,99,235,0.28)]">
          <ProductVisual
            name={product.name}
            serviceType={product.serviceType}
            imageUrl={product.imageUrl}
            aspect="poster"
          />

          {/* Subtle top & bottom gradient scrims */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/70 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
          />

          {/* Top Floating Badges */}
          <div className="absolute top-3 start-3 end-3 flex flex-wrap items-center justify-between gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold backdrop-blur-md ${getServiceBadgeStyle(product.serviceType)}`}
            >
              {getServiceBadge(product.serviceType)}
            </span>

            {product.rentalDuration ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-black/65 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 backdrop-blur-md">
                <ClockTimerIcon className="h-3 w-3" />
                <span>{product.rentalDuration}</span>
              </span>
            ) : (
              <StockBadge stock={product.stock} compact />
            )}
          </div>

          {/* Bottom Platform & Availability Strip on Poster */}
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
            <span className="truncate rounded-md border border-white/15 bg-black/60 px-2 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-md">
              <BidiText text={product.platform} />
            </span>

            {product.rentalDuration && (
              <StockBadge stock={product.stock} compact />
            )}
          </div>
        </div>

        {/* Clean Epic-Store Metadata Footer below Poster */}
        <div className="mt-3 flex flex-1 flex-col justify-between gap-2 px-0.5">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              {product.gameTitle && (
                <>
                  <span className="font-semibold text-blue-300/90">
                    <BidiText text={product.gameTitle} />
                  </span>
                  <span>•</span>
                </>
              )}
              <span className="inline-flex items-center gap-1 truncate">
                <BoltIcon className="h-3 w-3 shrink-0 text-emerald-400" />
                <span className="truncate">{product.deliveryLabel}</span>
              </span>
            </div>

            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-white transition-colors group-hover:text-blue-300 sm:text-[15px]">
              <BidiText text={product.name} />
            </h3>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <span className="text-base font-black tracking-tight text-white sm:text-lg">
              {displayPrice}
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}
