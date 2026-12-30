import Link from "next/link";
import { BidiText } from "@/features/catalog/bidi-text";
import { getCategoryHref } from "@/features/catalog/categories";
import { CategoryBadge } from "@/features/catalog/category-badge";
import { ExchangeRateNotice } from "@/features/catalog/exchange-rate-notice";
import {
  ArrowBackIcon,
  ArrowForwardIcon,
  BoltIcon,
  ClockTimerIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  TrashIcon,
} from "@/features/catalog/icons";
import { listVisibleCategories } from "@/features/catalog/queries";
import { formatMoney } from "@/lib/money";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import {
  clearCartAction,
  removeCartLineAction,
  updateCartLineQuantityAction,
} from "./actions";
import { MAX_QTY_PER_ITEM } from "./cart-cookie";
import { loadServerCart } from "./queries";

export function CartSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل سلة المشتريات…"
      className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-48" />
          <SkeletonBlock className="h-4 w-64 max-w-full" />
        </div>
        <div className="flex gap-2">
          <SkeletonBlock className="h-10 w-24 rounded-lg" />
          <SkeletonBlock className="h-10 w-28 rounded-lg" />
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-3.5 sm:space-y-4 lg:col-span-8">
          {["l1", "l2", "l3"].map((key) => (
            <div
              key={key}
              className="panel flex flex-col gap-3.5 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-5"
            >
              <div className="flex flex-1 items-start gap-3.5 sm:items-center sm:gap-4">
                <SkeletonBlock className="h-24 w-18 shrink-0 rounded-md sm:h-28 sm:w-21" />
                <div className="min-w-0 flex-1 space-y-2">
                  <SkeletonBlock className="h-5 w-24 rounded-md" />
                  <SkeletonBlock className="h-5 w-3/4" />
                  <SkeletonBlock className="h-4 w-1/2" />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                <SkeletonBlock className="h-7 w-24 rounded-md" />
                <SkeletonBlock className="h-10 w-28 rounded-lg" />
              </div>
            </div>
          ))}
        </div>

        <div className="panel panel-raised space-y-5 p-5 sm:p-6 lg:col-span-4">
          <SkeletonBlock className="h-7 w-32" />
          <div className="space-y-3">
            <div className="flex justify-between">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-4 w-12" />
            </div>
            <div className="flex justify-between">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-4 w-20" />
            </div>
          </div>
          <div className="stitch-t flex items-center justify-between pt-4">
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-9 w-28 rounded-md" />
          </div>
          <SkeletonBlock className="h-12 w-full rounded-lg" />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export async function CartView() {
  const cart = await loadServerCart();

  if (cart.lines.length === 0) {
    const categories = await listVisibleCategories();
    return (
      <div className="mx-auto max-w-4xl px-3.5 py-10 sm:px-6 sm:py-16 lg:px-8">
        <div className="panel panel-raised tape p-7 text-center sm:p-14">
          <div className="mx-auto flex h-14 w-14 -rotate-3 items-center justify-center rounded-xl border-2 border-bone/25 bg-brand text-bone shadow-[4px_4px_0_0_var(--tag)] sm:h-16 sm:w-16">
            <ShoppingBagIcon className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <h1 className="mt-5 font-display text-2xl text-bone sm:text-4xl">
            <span className="marker">سلة المشتريات فارغة حالياً</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-bone/70 sm:text-sm">
            تصفّح أقسام المتجر، واختر ما يناسبك وأضفه إلى سلتك.
          </p>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/#catalog"
              className="btn-primary min-h-12 px-7 py-3 text-lg"
            >
              <span>تصفح جميع العروض</span>
              <ArrowForwardIcon className="h-4 w-4" />
            </Link>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-3">
              {categories.slice(0, 2).map(({ slug, name }) => (
                <Link
                  key={slug}
                  href={getCategoryHref(slug)}
                  className="btn-ghost min-h-11 px-4 py-2.5 text-sm sm:px-5 sm:text-base"
                >
                  {name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const canCheckout = cart.totalUnits > 0 && !cart.hasOutOfStockLines;

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-10 lg:px-8">
      {/* Header Row */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
        <div>
          <h1 className="font-display text-2xl text-bone sm:text-4xl">
            <span className="marker">سلة المشتريات</span> ({cart.totalUnits})
          </h1>
          <p className="mt-1 text-xs text-bone/60 sm:text-sm">
            تُحسب جميع الأسعار لحظياً من قاعدة البيانات بعملتك المحلية
          </p>
        </div>

        <div className="flex items-center gap-2">
          <form action={clearCartAction}>
            <button
              type="submit"
              className="btn-ghost min-h-10 px-3.5 py-1.5 text-sm hover:border-hot hover:text-hot"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              <span>إفراغ</span>
            </button>
          </form>

          <Link
            href="/#catalog"
            className="btn-ghost min-h-10 px-3.5 py-1.5 text-sm"
          >
            <ArrowBackIcon className="h-3.5 w-3.5" />
            <span>متابعة التسوق</span>
          </Link>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Line Items Column (8 cols) */}
        <div className="space-y-3.5 sm:space-y-4 lg:col-span-8">
          {cart.hasOutOfStockLines && (
            <div className="rounded-xl border-2 border-hot/60 bg-hot/10 px-4 py-3 text-xs font-bold text-hot sm:text-sm">
              توجد عناصر في سلتك نفدت كميتها حالياً. يرجى إزالتها للمتابعة إلى
              صفحة إتمام الطلب.
            </div>
          )}

          {cart.lines.map((line) => {
            const maxAllowed = Math.min(MAX_QTY_PER_ITEM, line.product.stock);
            const unitFormatted = formatMoney(
              line.unitPriceMinor,
              cart.currency,
            );
            const lineFormatted = formatMoney(
              line.lineTotalMinor,
              cart.currency,
            );

            return (
              <div
                key={line.product.id}
                className={`panel flex flex-col gap-3.5 p-3.5 transition-colors sm:flex-row sm:items-center sm:gap-4 sm:p-5 ${
                  line.outOfStock
                    ? "border-hot/55 opacity-80"
                    : "hover:border-lilac/45"
                }`}
              >
                {/* Horizontal Top Row on Mobile (Wheatpaste Poster + Metadata) */}
                <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center sm:gap-4">
                  <Link
                    href={`/products/${line.product.slug}`}
                    className="paper h-24 w-18 shrink-0 -rotate-1 p-1 sm:h-28 sm:w-21"
                  >
                    <div className="h-full w-full overflow-hidden rounded-[0.2rem] bg-ink-3">
                      {line.product.imageUrl && (
                        // biome-ignore lint/performance/noImgElement: Local game poster thumbnail
                        <img
                          src={line.product.imageUrl}
                          alt={line.product.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CategoryBadge
                        {...line.product.category}
                        className="text-xs"
                      />
                      {line.product.platform && (
                        <span className="rounded-md border border-bone/20 bg-ink-3 px-2 py-0.5 text-[10px] font-semibold text-bone/80 sm:px-2.5 sm:text-[11px]">
                          <BidiText text={line.product.platform} />
                        </span>
                      )}
                      {line.product.rentalDuration && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-tag/45 bg-tag/15 px-2 py-0.5 text-[10px] font-bold text-tag sm:px-2.5 sm:text-[11px]">
                          <ClockTimerIcon className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          <span>{line.product.rentalDuration}</span>
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/products/${line.product.slug}`}
                      className="line-clamp-2 block text-sm font-bold leading-snug text-bone transition-colors hover:text-lilac sm:text-base"
                    >
                      <BidiText text={line.product.name} />
                    </Link>

                    <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-bone/60 sm:text-xs">
                      {line.product.deliveryLabel && (
                        <>
                          <BoltIcon className="h-3.5 w-3.5 shrink-0 text-tag" />
                          <span>{line.product.deliveryLabel}</span>
                          <span>•</span>
                        </>
                      )}
                      <span>الوحدة: {unitFormatted}</span>
                    </p>

                    {line.stockAdjusted && (
                      <p className="text-xs font-bold text-tag">
                        تم تعديل الكمية إلى الحد المتوفر (
                        {line.effectiveQuantity}
                        ).
                      </p>
                    )}

                    {line.outOfStock && (
                      <p className="text-xs font-bold text-hot">
                        نفدت كمية هذا العرض حالياً.
                      </p>
                    )}
                  </div>
                </div>

                {/* Touch-Friendly Quantity Controls & Line Total */}
                <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-bone/15 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  {!line.outOfStock && (
                    <span className="price-tag text-lg sm:text-xl">
                      {lineFormatted}
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    {!line.outOfStock && (
                      <div className="inline-flex items-center rounded-lg border-2 border-bone/25 bg-ink">
                        <form action={updateCartLineQuantityAction}>
                          <input
                            type="hidden"
                            name="productId"
                            value={line.product.id}
                          />
                          <input
                            type="hidden"
                            name="quantity"
                            value={line.effectiveQuantity - 1}
                          />
                          <button
                            type="submit"
                            aria-label="تقليل الكمية"
                            className="inline-flex h-10 w-10 items-center justify-center font-display text-xl text-bone transition-colors hover:text-lilac"
                          >
                            −
                          </button>
                        </form>

                        <span className="min-w-8 text-center font-display text-base text-bone">
                          {line.effectiveQuantity}
                        </span>

                        <form action={updateCartLineQuantityAction}>
                          <input
                            type="hidden"
                            name="productId"
                            value={line.product.id}
                          />
                          <input
                            type="hidden"
                            name="quantity"
                            value={line.effectiveQuantity + 1}
                          />
                          <button
                            type="submit"
                            disabled={line.effectiveQuantity >= maxAllowed}
                            aria-label="زيادة الكمية"
                            className="inline-flex h-10 w-10 items-center justify-center font-display text-xl text-bone transition-colors hover:text-lilac disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            +
                          </button>
                        </form>
                      </div>
                    )}

                    <form action={removeCartLineAction}>
                      <input
                        type="hidden"
                        name="productId"
                        value={line.product.id}
                      />
                      <button
                        type="submit"
                        aria-label="إزالة من السلة"
                        className="btn-ghost min-h-10 px-3 py-1.5 text-xs hover:border-hot hover:text-hot"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                        <span>إزالة</span>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Order Summary Dock (4 cols) */}
        <aside className="lg:sticky lg:top-40 lg:col-span-4">
          <div className="panel panel-raised tape space-y-5 p-5 sm:p-6">
            <h2 className="font-display text-2xl text-bone">ملخص الطلب</h2>

            <dl className="stitch-b space-y-3 pb-4 text-sm">
              <div className="flex items-center justify-between text-bone/75">
                <dt>عدد العناصر</dt>
                <dd className="font-display text-base text-lilac">
                  {cart.totalUnits}
                </dd>
              </div>
              <div className="flex items-center justify-between text-bone/75">
                <dt>المجموع الفرعي</dt>
                <dd className="font-bold text-bone">
                  {formatMoney(cart.subtotalMinor, cart.currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between text-bone/75">
                <dt>التسليم الرقمي</dt>
                <dd className="font-bold text-ok">مجاني وفوري</dd>
              </div>
            </dl>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-bone/85">
                الإجمالي المستحق
              </span>
              <span className="price-tag px-3.5 text-2xl sm:text-3xl">
                {formatMoney(cart.totalMinor, cart.currency)}
              </span>
            </div>

            {canCheckout ? (
              <Link
                href="/checkout"
                className="btn-primary min-h-12 w-full px-6 py-3.5 text-xl"
              >
                <span>المتابعة لإتمام الطلب</span>
                <ArrowForwardIcon className="h-4 w-4" />
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="min-h-12 w-full cursor-not-allowed rounded-lg border-2 border-hot/50 px-6 py-3.5 font-display text-base text-hot"
              >
                أزل العناصر غير المتوفرة للمتابعة
              </button>
            )}

            <div className="space-y-2 pt-1 text-xs text-bone/65">
              <p className="flex items-center gap-2">
                <ShieldCheckIcon className="h-4 w-4 shrink-0 text-ok" />
                <span>دفع إلكتروني مشفّر وآمن بعملتك المحلية</span>
              </p>
              <p className="flex items-center gap-2">
                <BoltIcon className="h-4 w-4 shrink-0 text-tag" />
                <span>حجز فوري للمخزون فور تأكيد بيانات الطلب</span>
              </p>
            </div>
          </div>

          <ExchangeRateNotice currency={cart.currency} />
        </aside>
      </div>
    </div>
  );
}
