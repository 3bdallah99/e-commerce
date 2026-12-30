import Link from "next/link";
import { notFound } from "next/navigation";
import { hasContact } from "@/features/appearance/contact";
import { ContactLinks } from "@/features/appearance/contact-links";
import { readStoreSettings } from "@/features/appearance/queries";
import { BidiText } from "@/features/catalog/bidi-text";
import { CategoryBadge } from "@/features/catalog/category-badge";
import {
  ArrowForwardIcon,
  BoltIcon,
  CheckCircleIcon,
  ClockTimerIcon,
  ShieldCheckIcon,
} from "@/features/catalog/icons";
import { BASE_CURRENCY, formatMoney } from "@/lib/money";
import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";
import { CopyButton } from "./copy-button";
import { DeliveryNote } from "./delivery-note";
import { OrderAnswers } from "./order-answers";
import { OrderVerifyForm } from "./order-verify-form";
import { getOrderForViewer } from "./queries";
import {
  formatOrderArabicDate,
  getFulfillmentStatusInfo,
  getOrderStatusInfo,
} from "./status";
import { TransferCard } from "./transfer-card";

export function OrderSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل تفاصيل الطلب…"
      className="mx-auto max-w-5xl space-y-6 px-3.5 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="panel panel-raised space-y-4 p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <SkeletonBlock className="h-6 w-32 rounded-md" />
              <SkeletonBlock className="h-6 w-28 rounded-md" />
            </div>
            <SkeletonBlock className="h-8 w-64 max-w-full" />
            <SkeletonBlock className="h-4 w-80 max-w-full" />
          </div>
          <SkeletonBlock className="h-10 w-32 rounded-md" />
        </div>
      </div>

      <div className="panel space-y-4 p-5 sm:p-6">
        <SkeletonBlock className="h-7 w-40" />
        {["i1", "i2"].map((key) => (
          <div key={key} className="flex items-center gap-3.5">
            <SkeletonBlock className="h-18 w-14 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1 space-y-2">
              <SkeletonBlock className="h-5 w-3/4" />
              <SkeletonBlock className="h-4 w-1/2" />
            </div>
            <SkeletonBlock className="h-6 w-20" />
          </div>
        ))}
      </div>

      <div className="panel space-y-3 p-5 sm:p-6">
        <SkeletonBlock className="h-6 w-36" />
        <div className="grid gap-3 sm:grid-cols-2">
          <SkeletonBlock className="h-4 w-44" />
          <SkeletonBlock className="h-4 w-52" />
        </div>
        <div className="stitch-t flex items-center justify-between pt-4">
          <SkeletonBlock className="h-5 w-28" />
          <SkeletonBlock className="h-8 w-32 rounded-md" />
        </div>
      </div>
    </SkeletonContainer>
  );
}

export async function OrderView({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getOrderForViewer(id);

  if (result.kind === "not_found") notFound();

  if (result.kind === "verify_required") {
    return <OrderVerifyForm orderId={result.orderId} />;
  }

  const { order } = result;
  // Not the cached settings: an old account number must never be shown here.
  const { contact, transfer } = await readStoreSettings();
  const statusInfo = getOrderStatusInfo(order.status);
  const fulfillmentInfo = getFulfillmentStatusInfo(order.fulfillmentStatus);
  const showFulfillmentCard =
    Boolean(order.fulfillmentNote) ||
    Boolean(order.rentalExpiresAt) ||
    order.fulfillmentStatus !== "pending";

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-3.5 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Top Hero Status Card */}
      <section className="panel panel-raised tape p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`stamp inline-flex items-center gap-1.5 px-3 py-0.5 text-sm ${statusInfo.stampStyle}`}
              >
                <CheckCircleIcon className="h-3.5 w-3.5" />
                <span>{statusInfo.badge}</span>
              </span>

              <span
                className={`stamp inline-flex items-center gap-1.5 px-3 py-0.5 text-xs ${fulfillmentInfo.stampStyle}`}
              >
                <span>{fulfillmentInfo.badge}</span>
              </span>

              <span className="rounded-lg border-2 border-bone/20 bg-ink px-3 py-1 text-xs text-bone/75">
                رقم الطلب:{" "}
                <strong dir="ltr" className="font-mono text-bone">
                  {order.orderNumber}
                </strong>
              </span>
            </div>

            <h1 className="pt-1 font-display text-2xl text-bone sm:text-4xl">
              <span className="marker">{statusInfo.title}</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-bone/75">
              {statusInfo.detail}
            </p>
          </div>

          <div className="rounded-xl border-2 border-bone/15 bg-ink px-4 py-3 text-end">
            <span className="block text-[11px] text-bone/55">
              تاريخ إنشاء الطلب
            </span>
            <span className="text-xs font-bold text-bone">
              {formatOrderArabicDate(order.createdAt)}
            </span>
          </div>
        </div>
      </section>

      {order.status === "pending_payment" && transfer.enabled && (
        <TransferCard
          instructions={transfer.instructions}
          amount={formatMoney(order.totalMinor, order.currency)}
          baseAmount={
            order.currency === BASE_CURRENCY
              ? null
              : formatMoney(order.subtotalBaseMinor, BASE_CURRENCY)
          }
          orderNumber={order.orderNumber}
          whatsapp={contact.whatsapp}
        />
      )}

      {showFulfillmentCard && (
        <section className="panel panel-raised space-y-3.5 border-lilac/45 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="font-display text-2xl text-tag">
              بطاقة التسليم والتفعيل الرقمي
            </h2>
            <span
              className={`stamp px-3 py-0.5 text-xs ${fulfillmentInfo.stampStyle}`}
            >
              {fulfillmentInfo.badge}
            </span>
          </div>

          {order.fulfillmentNote ? (
            <div className="space-y-2">
              <DeliveryNote note={order.fulfillmentNote} />
              <CopyButton value={order.fulfillmentNote} label="نسخ الرسالة" />
            </div>
          ) : (
            <p className="text-xs text-bone/70">
              يعمل فريق التفعيل حالياً على شحن المعرّف أو تجهيز بيانات الحساب
              الرقمي لهذا الطلب.
            </p>
          )}

          {order.rentalExpiresAt && (
            <p className="inline-flex items-center gap-2 rounded-lg border border-tag/45 bg-tag/15 px-3 py-1.5 text-xs font-bold text-tag">
              <ClockTimerIcon className="h-4 w-4" />
              <span>
                ينتهي إيجار الحساب في:{" "}
                {formatOrderArabicDate(order.rentalExpiresAt)}
              </span>
            </p>
          )}
        </section>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Snapshotted Order Items (7 cols) */}
        <section className="panel space-y-4 p-5 sm:p-6 lg:col-span-7">
          <h2 className="font-display text-2xl text-bone">
            الباقات والعناصر المحجوزة ({order.items.length})
          </h2>

          <ul className="divide-y divide-bone/10">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-4 py-4 first:pt-1 last:pb-1"
              >
                <Link
                  href={`/products/${item.productSlug}`}
                  className="paper h-20 w-15 shrink-0 -rotate-1 p-0.5"
                >
                  <div className="h-full w-full overflow-hidden rounded-[0.18rem] bg-ink-3">
                    {item.imageUrl && (
                      // biome-ignore lint/performance/noImgElement: Snapshotted product poster thumbnail
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                </Link>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CategoryBadge
                      badge={item.categoryBadge}
                      color={item.categoryColor}
                      className="text-[11px]"
                    />
                    <span className="text-[11px] text-bone/60">
                      <BidiText text={item.platform} />
                    </span>
                    {item.rentalDuration && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-tag">
                        <ClockTimerIcon className="h-3 w-3" />
                        <span>{item.rentalDuration}</span>
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/products/${item.productSlug}`}
                    className="block text-sm font-bold text-bone transition-colors hover:text-lilac"
                  >
                    <BidiText text={item.productName} />
                  </Link>

                  <p className="text-xs text-bone/60">
                    {formatMoney(item.unitPriceMinor, order.currency)} ×{" "}
                    <span className="font-display text-sm text-bone">
                      {item.quantity}
                    </span>
                    {item.deliveryLabel && ` • ${item.deliveryLabel}`}
                  </p>
                  <OrderAnswers answers={item.answers} />
                </div>

                <span className="shrink-0 font-display text-base text-bone sm:text-lg">
                  {formatMoney(item.lineTotalMinor, order.currency)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="stitch-t space-y-2.5 pt-4 text-sm">
            <div className="flex items-center justify-between text-bone/75">
              <dt>المجموع الفرعي المحفوظ</dt>
              <dd className="font-bold text-bone">
                {formatMoney(order.subtotalMinor, order.currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between text-bone/75">
              <dt>رسوم التسليم الرقمي</dt>
              <dd className="font-bold text-ok">مجاني</dd>
            </div>
            <div className="stitch-t flex items-center justify-between gap-3 pt-3">
              <dt className="font-bold text-bone">الإجمالي المثبّت</dt>
              <dd className="price-tag px-3.5 text-2xl sm:text-3xl">
                {formatMoney(order.totalMinor, order.currency)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Customer Delivery Metadata & Next Steps (5 cols) */}
        <aside className="space-y-5 lg:col-span-5">
          <section className="panel space-y-4 p-5 sm:p-6">
            <h2 className="font-display text-2xl text-bone">
              بيانات الاستلام الرقمي
            </h2>

            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-bone/55">الاسم</dt>
                <dd className="mt-0.5 text-sm font-bold text-bone">
                  {order.customerName}
                </dd>
              </div>

              <div>
                <dt className="text-bone/55">البريد الإلكتروني</dt>
                <dd
                  dir="ltr"
                  className="mt-0.5 break-all text-end font-mono text-sm font-bold text-lilac"
                >
                  {order.customerEmail}
                </dd>
              </div>

              {order.customerPhone && (
                <div>
                  <dt className="text-bone/55">رقم التواصل</dt>
                  <dd
                    dir="ltr"
                    className="mt-0.5 text-end font-mono text-sm text-bone"
                  >
                    {order.customerPhone}
                  </dd>
                </div>
              )}

              {order.answers.length > 0 && (
                <OrderAnswers answers={order.answers} />
              )}

              {order.customerNotes && (
                <div>
                  <dt className="text-bone/55">ملاحظات الطلب</dt>
                  <dd className="mt-0.5 text-sm leading-relaxed text-bone/85">
                    {order.customerNotes}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {hasContact(contact) && (
            <section className="panel space-y-4 p-5 sm:p-6">
              <h2 className="font-display text-2xl text-bone">
                تحتاج إلى مساعدة؟
              </h2>
              <ContactLinks
                contact={contact}
                message={`بخصوص الطلب ${order.orderNumber}`}
              />
            </section>
          )}

          <section className="panel panel-raised space-y-3.5 p-5 text-xs text-bone/75 sm:p-6">
            <p className="flex items-start gap-2.5">
              <BoltIcon className="mt-0.5 h-4 w-4 shrink-0 text-tag" />
              <span>
                احتفظ برقم الطلب المرجعي{" "}
                <strong dir="ltr" className="font-mono text-lilac">
                  {order.orderNumber}
                </strong>{" "}
                {hasContact(contact)
                  ? "لمتابعة حالة التفعيل أو التواصل مع الدعم."
                  : "لمتابعة حالة التفعيل."}
              </span>
            </p>
            <p className="flex items-start gap-2.5">
              <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-ok" />
              <span>
                السعر والعملة المحفوظة في هذا الطلب ثابتان ولن يتأثرا بأي تغير
                لاحق في أسعار الصرف أو أسعار المنتجات.
              </span>
            </p>

            <div className="pt-2">
              <Link
                href="/#catalog"
                className="btn-primary min-h-12 w-full px-5 py-3 text-lg"
              >
                <span>العودة لتصفح المتجر</span>
                <ArrowForwardIcon className="h-4 w-4" />
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
