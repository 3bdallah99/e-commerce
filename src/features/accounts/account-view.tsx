import Link from "next/link";
import { redirect } from "next/navigation";
import { getStoreSettings } from "@/features/appearance/queries";
import { BidiText } from "@/features/catalog/bidi-text";
import {
  ArrowForwardIcon,
  CheckCircleIcon,
  ClockTimerIcon,
  ShieldCheckIcon,
  UserIcon,
} from "@/features/catalog/icons";
import { listOrdersForAccount } from "@/features/orders/queries";
import {
  formatOrderArabicDate,
  getFulfillmentStatusInfo,
  getOrderStatusInfo,
} from "@/features/orders/status";
import { getServerSession, isAdminRole } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import { signOutAction } from "./actions";
import { ClaimGuestOrderForm } from "./auth-forms";

export function AccountSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل حسابك وسجل طلباتك…"
      className="mx-auto max-w-6xl space-y-6 px-3.5 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="panel panel-raised p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <SkeletonBlock className="h-13 w-13 shrink-0 rounded-xl" />
            <div className="space-y-2">
              <SkeletonBlock className="h-5 w-28 rounded-md" />
              <SkeletonBlock className="h-7 w-44" />
              <SkeletonBlock className="h-4 w-52" />
            </div>
          </div>
          <SkeletonBlock className="h-10 w-28 rounded-lg" />
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-4 lg:col-span-8">
          <SkeletonBlock className="h-7 w-44" />
          {["a1", "a2", "a3"].map((key) => (
            <div key={key} className="panel space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SkeletonBlock className="h-6 w-36 rounded-md" />
                <SkeletonBlock className="h-6 w-24 rounded-md" />
              </div>
              <SkeletonBlock className="h-4 w-3/4" />
              <SkeletonBlock className="h-4 w-1/2" />
            </div>
          ))}
        </div>

        <div className="panel space-y-4 p-5 sm:p-6 lg:col-span-4">
          <SkeletonBlock className="h-6 w-32" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-11 w-full rounded-lg" />
          <SkeletonBlock className="h-11 w-full rounded-lg" />
          <SkeletonBlock className="h-11 w-full rounded-lg" />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export async function AccountView() {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in?next=/account");
  }

  const isAdmin = isAdminRole(session.user.role);
  const [accountOrders, { identity }] = await Promise.all([
    listOrdersForAccount(session.user.id),
    getStoreSettings(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3.5 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Account Profile Header Card */}
      <section className="panel panel-raised tape p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-13 w-13 shrink-0 -rotate-3 items-center justify-center rounded-xl border-2 border-bone/25 bg-brand text-bone shadow-[4px_4px_0_0_var(--tag)]">
              <UserIcon className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`stamp text-xs ${
                    isAdmin ? "bg-tag text-ink" : "bg-lilac text-ink"
                  }`}
                >
                  {isAdmin ? "مدير المتجر" : `عضو ${identity.name}`}
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-xs font-semibold text-bone/70"
                >
                  {session.user.email}
                </span>
              </div>

              <h1 className="font-display text-2xl text-bone sm:text-4xl">
                <span className="marker">أهلاً، {session.user.name}</span>
              </h1>
              <p className="text-xs text-bone/65 sm:text-sm">
                جميع طلباتك الرقمية المحفوظة هنا متاحة لك عبر أي جوال أو جهاز
                آخر فور تسجيل دخولك.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <Link
                href="/admin"
                className="btn-brand min-h-10 px-4 py-2 text-base"
              >
                <ShieldCheckIcon className="h-4 w-4" />
                <span>لوحة الإدارة</span>
              </Link>
            )}

            <form action={signOutAction}>
              <button
                type="submit"
                className="btn-ghost min-h-10 px-4 py-2 text-sm hover:border-hot hover:text-hot"
              >
                تسجيل الخروج
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Cross-Device Order History (8 cols) */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl text-tag sm:text-3xl">
              سجل طلباتك عبر جميع الأجهزة ({accountOrders.length})
            </h2>
            <Link
              href="/#catalog"
              className="text-xs font-bold text-bone/75 underline decoration-2 underline-offset-4 hover:text-lilac"
            >
              تصفح المتجر
            </Link>
          </div>

          {accountOrders.length === 0 ? (
            <div className="panel space-y-4 p-6 sm:p-8">
              <h3 className="font-display text-2xl text-bone">
                لا توجد طلبات مرتبطة بحسابك حتى الآن
              </h3>
              <p className="text-sm leading-relaxed text-bone/70">
                اختر ما يناسبك من عروض المتجر، وسيُحفظ كل طلب هنا تلقائياً.
              </p>
              <div className="pt-1">
                <Link
                  href="/#catalog"
                  className="btn-primary min-h-11 px-6 py-2.5 text-lg"
                >
                  <span>استكشف العروض</span>
                  <ArrowForwardIcon className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {accountOrders.map((order) => {
                const statusInfo = getOrderStatusInfo(order.status);
                const fulfillmentInfo = getFulfillmentStatusInfo(
                  order.fulfillmentStatus,
                );

                return (
                  <li key={order.id}>
                    <Link
                      href={`/orders/${order.id}`}
                      className="panel group block space-y-3.5 p-4 transition-colors hover:border-lilac/55 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`stamp inline-flex items-center gap-1 text-xs ${statusInfo.stampStyle}`}
                          >
                            <CheckCircleIcon className="h-3.5 w-3.5" />
                            <span>{statusInfo.badge}</span>
                          </span>
                          <span
                            className={`stamp text-xs ${fulfillmentInfo.stampStyle}`}
                          >
                            {fulfillmentInfo.badge}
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
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-bone/60">
                              <span>إجمالي العناصر: {order.totalUnits}</span>
                              {order.rentalExpiresAt && (
                                <span className="inline-flex items-center gap-1 font-bold text-tag">
                                  <ClockTimerIcon className="h-3 w-3" />
                                  <span>
                                    ينتهي:{" "}
                                    {formatOrderArabicDate(
                                      order.rentalExpiresAt,
                                    )}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <span className="price-tag text-lg">
                            {formatMoney(order.totalMinor, order.currency)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-lilac">
                            <span>التفاصيل والتفعيل</span>
                            <ArrowForwardIcon className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Claim Prior Guest Order Column (4 cols) */}
        <aside className="lg:sticky lg:top-40 lg:col-span-4">
          <ClaimGuestOrderForm />
        </aside>
      </div>
    </div>
  );
}
