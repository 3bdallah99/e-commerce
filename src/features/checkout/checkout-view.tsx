import Link from "next/link";
import { redirect } from "next/navigation";
import { readStoreSettings } from "@/features/appearance/queries";
import { loadServerCart } from "@/features/cart/queries";
import { BidiText } from "@/features/catalog/bidi-text";
import { CategoryBadge } from "@/features/catalog/category-badge";
import { ExchangeRateNotice } from "@/features/catalog/exchange-rate-notice";
import {
  ArrowBackIcon,
  ClockTimerIcon,
  UserIcon,
} from "@/features/catalog/icons";
import { listProductFields } from "@/features/catalog/queries";
import { getVisitorCountry } from "@/features/pricing/visitor-pricing";
import { getServerSession } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { phoneCountryFor } from "@/lib/phone";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import { CheckoutForm } from "./checkout-form";

export function CheckoutSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تجهيز صفحة إتمام الطلب…"
      className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-52" />
          <SkeletonBlock className="h-4 w-64 max-w-full" />
        </div>
        <SkeletonBlock className="h-10 w-28 rounded-lg" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-6 lg:col-span-7">
          <div className="panel space-y-4 p-5 sm:p-6">
            <SkeletonBlock className="h-7 w-48" />
            <div className="grid gap-4 sm:grid-cols-2">
              <SkeletonBlock className="h-12 w-full rounded-lg" />
              <SkeletonBlock className="h-12 w-full rounded-lg" />
            </div>
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
          <div className="panel space-y-4 p-5 sm:p-6">
            <SkeletonBlock className="h-7 w-44" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
            <SkeletonBlock className="h-20 w-full rounded-lg" />
          </div>
          <div className="panel panel-raised space-y-4 p-5 sm:p-6">
            <SkeletonBlock className="h-7 w-52" />
            <SkeletonBlock className="h-13 w-full rounded-lg" />
          </div>
        </div>

        <div className="panel panel-raised space-y-5 p-5 sm:p-6 lg:col-span-5">
          <SkeletonBlock className="h-7 w-40" />
          {["s1", "s2"].map((key) => (
            <div key={key} className="flex items-center gap-3.5">
              <SkeletonBlock className="h-18 w-14 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-3/4" />
                <SkeletonBlock className="h-3.5 w-1/3" />
              </div>
              <SkeletonBlock className="h-5 w-16" />
            </div>
          ))}
          <div className="stitch-t flex items-center justify-between pt-4">
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-9 w-28 rounded-md" />
          </div>
        </div>
      </div>
    </SkeletonContainer>
  );
}

export async function CheckoutView() {
  const [cart, session] = await Promise.all([
    loadServerCart(),
    getServerSession(),
  ]);

  if (cart.lines.length === 0 || cart.totalUnits === 0) {
    redirect("/cart");
  }

  if (cart.hasOutOfStockLines) {
    redirect("/cart");
  }

  const [fieldsByProduct, { checkout, transfer }, country] = await Promise.all([
    listProductFields(cart.lines.map((line) => line.product.id)),
    // Not the cached settings: the order is checked against the saved ones.
    readStoreSettings(),
    getVisitorCountry(),
  ]);
  const checkoutLines = cart.lines.flatMap(({ product }) => {
    const fields = fieldsByProduct.get(product.id);
    return fields
      ? [{ productId: product.id, name: product.name, fields }]
      : [];
  });

  const formattedTotal = formatMoney(cart.totalMinor, cart.currency);

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
        <div>
          <h1 className="font-display text-2xl text-bone sm:text-4xl">
            <span className="marker">إتمام الطلب الرقمي</span>
          </h1>
          <p className="mt-1 text-xs text-bone/60 sm:text-sm">
            أكمل بيانات الاستلام لحجز الباقات بالسعر المحدّد بعملتك المحلية
          </p>
        </div>

        <Link href="/cart" className="btn-ghost min-h-10 px-3.5 py-1.5 text-sm">
          <ArrowBackIcon className="h-3.5 w-3.5" />
          <span>تعديل السلة</span>
        </Link>
      </div>

      {/* Collapsible Top Order Summary Banner on Mobile (<lg) */}
      <details className="panel mb-5 overflow-hidden lg:hidden">
        <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-bone">
          <span className="text-lilac">
            ملخص الطلب ({cart.totalUnits} عناصر) — اضغط للعرض
          </span>
          <span className="price-tag text-base">{formattedTotal}</span>
        </summary>
        <div className="stitch-t px-4 py-3">
          <ul className="divide-y divide-bone/10 text-xs">
            {cart.lines.map((line) => (
              <li
                key={line.product.id}
                className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
              >
                <span className="truncate text-bone/80">
                  <BidiText text={line.product.name} /> ×{" "}
                  <strong className="font-display text-sm text-bone">
                    {line.effectiveQuantity}
                  </strong>
                </span>
                <span className="shrink-0 font-bold text-bone">
                  {formatMoney(line.lineTotalMinor, cart.currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </details>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Form Column (7 cols) */}
        <div className="space-y-4 lg:col-span-7">
          {session ? (
            <div className="panel flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-bone/80">
              <span className="flex items-center gap-2">
                <UserIcon className="h-4 w-4 shrink-0 text-ok" />
                <span>
                  تطلب الآن بحسابك{" "}
                  <strong className="text-bone">{session.user.name}</strong> —
                  سيُحفظ الطلب تلقائياً عبر جميع أجهزتك.
                </span>
              </span>
              <Link
                href="/account"
                className="font-bold text-lilac hover:text-tag"
              >
                حسابي
              </Link>
            </div>
          ) : (
            <div className="panel flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-bone/75">
              <span>
                لديك حساب في المتجر؟ احفظ طلبك للوصول إليه من أي جهاز.
              </span>
              <Link
                href="/sign-in?next=/checkout"
                className="font-bold text-tag underline decoration-2 underline-offset-4 hover:text-lilac"
              >
                تسجيل الدخول
              </Link>
            </div>
          )}

          <CheckoutForm
            lines={checkoutLines}
            settings={checkout}
            paysByTransfer={transfer.enabled}
            defaultPhoneCountry={phoneCountryFor(country)}
            formattedTotal={formattedTotal}
            defaultCustomerName={session?.user.name ?? ""}
            defaultCustomerEmail={session?.user.email ?? ""}
          />
        </div>

        {/* Summary Column (5 cols) */}
        <aside className="lg:sticky lg:top-40 lg:col-span-5">
          <div className="panel panel-raised tape-lilac space-y-5 p-5 sm:p-6">
            <div className="stitch-b flex items-center justify-between pb-4">
              <h2 className="font-display text-2xl text-bone">
                مراجعة الباقات ({cart.totalUnits})
              </h2>
              <Link
                href="/cart"
                className="text-xs font-bold text-tag underline decoration-2 underline-offset-4 hover:text-lilac"
              >
                تعديل
              </Link>
            </div>

            <ul className="divide-y divide-bone/10">
              {cart.lines.map((line) => (
                <li
                  key={line.product.id}
                  className="flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="paper h-18 w-14 shrink-0 -rotate-1 p-0.5">
                    <div className="h-full w-full overflow-hidden rounded-[0.18rem] bg-ink-3">
                      {line.product.imageUrl && (
                        // biome-ignore lint/performance/noImgElement: Local game poster thumbnail
                        <img
                          src={line.product.imageUrl}
                          alt={line.product.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <CategoryBadge
                        {...line.product.category}
                        className="text-[11px]"
                      />
                      {line.product.rentalDuration && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-tag">
                          <ClockTimerIcon className="h-3 w-3" />
                          <span>{line.product.rentalDuration}</span>
                        </span>
                      )}
                    </div>

                    <p className="line-clamp-1 text-xs font-bold text-bone sm:text-sm">
                      <BidiText text={line.product.name} />
                    </p>

                    <p className="text-xs text-bone/60">
                      الكمية:{" "}
                      <span className="font-display text-sm text-bone">
                        {line.effectiveQuantity}
                      </span>
                    </p>
                  </div>

                  <span className="shrink-0 font-display text-base text-bone">
                    {formatMoney(line.lineTotalMinor, cart.currency)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="stitch-t space-y-2.5 pt-4 text-sm">
              <div className="flex items-center justify-between text-bone/75">
                <dt>المجموع الفرعي</dt>
                <dd className="font-bold text-bone">{formattedTotal}</dd>
              </div>
              <div className="flex items-center justify-between text-bone/75">
                <dt>التسليم الرقمي الفوري</dt>
                <dd className="font-bold text-ok">مجاني</dd>
              </div>
              <div className="stitch-t flex items-center justify-between gap-3 pt-3">
                <dt className="text-sm font-bold text-bone">
                  الإجمالي النهائي
                </dt>
                <dd className="price-tag px-3.5 text-2xl sm:text-3xl">
                  {formattedTotal}
                </dd>
              </div>
            </dl>
          </div>

          <ExchangeRateNotice currency={cart.currency} />
        </aside>
      </div>
    </div>
  );
}
