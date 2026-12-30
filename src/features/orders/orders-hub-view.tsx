import Link from "next/link";
import { BidiText } from "@/features/catalog/bidi-text";
import {
  ArrowBackIcon,
  ArrowForwardIcon,
  BoltIcon,
  CheckCircleIcon,
} from "@/features/catalog/icons";
import { formatMoney } from "@/lib/money";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import { OrderLookupForm } from "./order-lookup-form";
import { listAuthorizedOrdersForViewer } from "./queries";
import { formatOrderArabicDate, getOrderStatusInfo } from "./status";

export function OrdersHubSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل صفحة متابعة الطلبات…"
      className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-9">
        <div className="space-y-2">
          <SkeletonBlock className="h-9 w-52" />
          <SkeletonBlock className="h-4 w-64 max-w-full" />
        </div>
        <SkeletonBlock className="h-10 w-28 rounded-lg" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-7">
          <SkeletonBlock className="h-7 w-48" />
          {["o1", "o2", "o3"].map((key) => (
            <div key={key} className="panel space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SkeletonBlock className="h-6 w-36 rounded-md" />
                <SkeletonBlock className="h-6 w-24 rounded-md" />
              </div>
              <SkeletonBlock className="h-4 w-2/3" />
              <SkeletonBlock className="h-4 w-1/2" />
            </div>
          ))}
        </div>

        <div className="panel panel-raised space-y-4 p-5 sm:p-6 lg:col-span-5">
          <SkeletonBlock className="h-6 w-36" />
          <SkeletonBlock className="h-4 w-full" />
          <div className="space-y-1.5">
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <SkeletonBlock className="h-3.5 w-32" />
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>
          <SkeletonBlock className="h-12 w-full rounded-lg" />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export async function OrdersHubView() {
  const recentOrders = await listAuthorizedOrdersForViewer();

  return (
    <div className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-9">
        <div>
          <h1 className="font-display text-2xl text-bone sm:text-4xl">
            <span className="marker">متابعة الطلبات الرقمية</span>
          </h1>
          <p className="mt-1 text-xs text-bone/60 sm:text-sm">
            تحقق من حالة الشحن والأكواد والحسابات المستأجرة في أي وقت
          </p>
        </div>

        <Link
          href="/#catalog"
          className="btn-ghost min-h-10 px-3.5 py-1.5 text-sm"
        >
          <ArrowBackIcon className="h-3.5 w-3.5" />
          <span>العودة للمتجر</span>
        </Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Saved Recent Orders on This Device (7 cols when present, or helpful guide) */}
        <div className="space-y-4 lg:col-span-7">
          {recentOrders.length > 0 ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl text-tag">
                  طلباتك المحفوظة على هذا الجهاز ({recentOrders.length})
                </h2>
              </div>

              <ul className="space-y-3.5">
                {recentOrders.map((order) => {
                  const statusInfo = getOrderStatusInfo(order.status);
                  return (
                    <li key={order.id}>
                      <Link
                        href={`/orders/${order.id}`}
                        className="panel group block space-y-3.5 p-4 transition-colors hover:border-lilac/55 sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`stamp inline-flex items-center gap-1 text-xs ${statusInfo.stampStyle}`}
                            >
                              <CheckCircleIcon className="h-3.5 w-3.5" />
                              <span>{statusInfo.badge}</span>
                            </span>
                            <span
                              dir="ltr"
                              className="rounded-md border border-bone/20 bg-ink px-2.5 py-0.5 font-mono text-xs font-bold text-bone"
                            >
                              {order.orderNumber}
                            </span>
                          </div>

                          <span className="text-[11px] text-bone/55">
                            {formatOrderArabicDate(order.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div className="flex items-center [&>*+*]:-ms-2.5">
                              {order.previewItems.map((item) => (
                                <div
                                  key={item.id}
                                  className="paper h-14 w-11 shrink-0 -rotate-1 p-0.5"
                                >
                                  <div className="h-full w-full overflow-hidden rounded-[0.15rem] bg-ink-3">
                                    {item.imageUrl && (
                                      // biome-ignore lint/performance/noImgElement: Local order poster thumbnail
                                      <img
                                        src={item.imageUrl}
                                        alt={item.productName}
                                        className="h-full w-full object-cover"
                                      />
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 text-sm font-bold text-bone transition-colors group-hover:text-lilac">
                                {order.previewItems[0] ? (
                                  <BidiText
                                    text={order.previewItems[0].productName}
                                  />
                                ) : (
                                  "طلب رقمي"
                                )}
                              </p>
                              <p className="mt-0.5 text-xs text-bone/60">
                                إجمالي العناصر: {order.totalUnits}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-col items-end gap-1.5">
                            <span className="price-tag text-lg">
                              {formatMoney(order.totalMinor, order.currency)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-lilac">
                              <span>التفاصيل</span>
                              <ArrowForwardIcon className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <section className="panel space-y-4 p-6 sm:p-7">
              <span className="stamp bg-tag text-sm text-ink">
                تتبّع فوري للطلبات
              </span>
              <h2 className="font-display text-2xl text-bone sm:text-3xl">
                لا توجد طلبات محفوظة على هذا المتصفح حالياً
              </h2>
              <p className="text-sm leading-relaxed text-bone/70">
                إذا طلبت من جهاز آخر، أدخل رقم الطلب المرجعي وبريدك الإلكتروني
                في النموذج المقابل لفتح صفحة الطلب مباشرة.
              </p>

              <div className="stitch-t space-y-2.5 pt-4 text-xs text-bone/65">
                <p className="flex items-center gap-2">
                  <BoltIcon className="h-4 w-4 shrink-0 text-tag" />
                  <span>
                    تجد رقم الطلب بصيغة{" "}
                    <strong dir="ltr" className="font-mono text-lilac">
                      PV-YYYYMMDD-XXXXXX
                    </strong>{" "}
                    في صفحة التأكيد.
                  </span>
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/#catalog"
                  className="btn-ghost min-h-11 px-5 py-2.5 text-base"
                >
                  <span>تصفح أحدث العروض</span>
                  <ArrowForwardIcon className="h-4 w-4" />
                </Link>
              </div>
            </section>
          )}
        </div>

        {/* Order Number + Email Lookup Form (5 cols) */}
        <div className="lg:sticky lg:top-40 lg:col-span-5">
          <OrderLookupForm />
        </div>
      </div>
    </div>
  );
}
