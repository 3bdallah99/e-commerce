import Link from "next/link";
import { notFound } from "next/navigation";
import { BidiText } from "@/features/catalog/bidi-text";
import { ArrowBackIcon } from "@/features/catalog/icons";
import { CopyButton } from "@/features/orders/copy-button";
import { answersText } from "@/features/orders/delivery-message";
import { formatOrderArabicDate } from "@/features/orders/status";
import { BASE_CURRENCY, formatMoney } from "@/lib/money";
import { whatsappDigits } from "@/lib/phone";
import { cancelUnpaidOrderAdminAction } from "./actions";
import { getSettingsForAdmin } from "./appearance/queries";
import { resolveAdminPageAccess } from "./auth";
import { ConfirmButton } from "./confirm-button";
import { OrderFulfillmentForm } from "./order-fulfillment-form";
import type { MessageTarget } from "./order-message-picker";
import { listDeliveryMessages } from "./order-settings/queries";
import { OrderStateTag } from "./orders-view";
import { undoTransferAdminAction } from "./payment-actions";
import { PaymentForm } from "./payment-form";
import { getOrder } from "./queries";

type AdminOrder = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

/** One thing the customer filled in, large and easy to copy. */
function AnswerList({ answers }: { answers: AdminOrder["answers"] }) {
  if (answers.length === 0) return null;
  return (
    <dl className="mt-3 space-y-2">
      {answers.map((answer) => (
        <div
          key={answer.fieldId}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-ink px-3 py-2"
        >
          <dt className="text-xs text-bone/65">{answer.label}</dt>
          <dd className="min-w-0 whitespace-pre-line break-words text-lg font-bold text-ok">
            <bdi>{answer.value}</bdi>
          </dd>
          <CopyButton value={answer.value} />
        </div>
      ))}
    </dl>
  );
}

/** Who confirmed a transfer and when, with a way back from a mistake. */
function TransferSummary({ order }: { order: AdminOrder }) {
  // The same rules as `undoTransferAdminAction`.
  const canUndo =
    ["pending", "issue"].includes(order.fulfillmentStatus) &&
    !order.fulfillmentNote &&
    !order.rentalExpiresAt;

  return (
    <section className="adm-card space-y-3 border-ok/40 p-5 text-sm">
      <h2 className="font-bold text-ok">وصل المبلغ بالتحويل</h2>
      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-xs text-bone/60">رقم العملية أو المرسل</dt>
          <dd className="break-words font-semibold">
            <bdi>{order.paymentReference}</bdi>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-bone/60">أكّده</dt>
          <dd className="break-words">
            <bdi dir="ltr">{order.paymentConfirmedBy}</bdi>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-bone/60">وقت التأكيد</dt>
          <dd>{order.paidAt && formatOrderArabicDate(order.paidAt)}</dd>
        </div>
      </dl>
      {canUndo && (
        <form action={undoTransferAdminAction}>
          <input type="hidden" name="orderId" value={order.id} />
          <ConfirmButton
            label="أكّدته بالخطأ"
            question="يعود الطلب إلى انتظار الدفع، ويُمسح رقم العملية."
            confirmLabel="نعم، ألغِ التأكيد"
          />
        </form>
      )}
    </section>
  );
}

export async function OrderDetailView({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const [order, messages, { identity }] = await Promise.all([
    params.then(({ id }) => getOrder(id)),
    listDeliveryMessages(),
    getSettingsForAdmin(),
  ]);
  if (!order) notFound();

  const targets: MessageTarget[] = order.items.map((item) => ({
    itemId: item.id,
    productName: item.productName,
    categorySlug: item.serviceType,
    isRental: item.saleKind === "rental",
    values: {
      "اسم العميل": order.customerName,
      "رقم الطلب": order.orderNumber,
      "اسم المنتج": item.productName,
      "بيانات العميل": answersText(item.answers),
    },
  }));

  const contact = [
    { label: "البريد", value: order.customerEmail },
    { label: "الهاتف", value: order.customerPhone },
  ].filter((row) => row.value);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Link href="/admin" className="adm-btn">
          <ArrowBackIcon className="h-4 w-4" />
          <span>الطلبات</span>
        </Link>
        <h1 className="text-xl font-bold">
          <bdi dir="ltr">{order.orderNumber}</bdi>
        </h1>
        <OrderStateTag state={order.state} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_19rem]">
        <div className="space-y-4">
          <section aria-label="المنتجات المطلوبة" className="adm-card px-5">
            <ul className="divide-y divide-bone/10">
              {order.items.map((item) => (
                <li key={item.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="font-bold hover:text-lilac"
                      >
                        <BidiText text={item.productName} />
                      </Link>
                      <p className="mt-0.5 text-xs text-bone/60">
                        {[
                          item.categoryBadge,
                          item.platform,
                          item.rentalDuration,
                          `الكمية ${item.quantity}`,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold">
                      {formatMoney(item.lineTotalMinor, order.currency)}
                    </span>
                  </div>
                  <AnswerList answers={item.answers} />
                </li>
              ))}
            </ul>
          </section>

          {order.status === "pending_payment" && (
            <PaymentForm
              orderId={order.id}
              formattedTotal={formatMoney(order.totalMinor, order.currency)}
              formattedBase={
                order.currency === BASE_CURRENCY
                  ? null
                  : formatMoney(order.subtotalBaseMinor, BASE_CURRENCY)
              }
            />
          )}
          {order.paymentMethod === "transfer" && (
            <TransferSummary order={order} />
          )}

          {order.state === "cancelled" ? (
            <p className="adm-card p-5 text-sm text-bone/70">
              هذا الطلب ملغي، ولا يمكن تعديله.
            </p>
          ) : (
            <OrderFulfillmentForm
              orderId={order.id}
              orderStatus={order.status}
              initialFulfillmentStatus={order.fulfillmentStatus}
              initialFulfillmentNote={order.fulfillmentNote}
              initialRentalExpiresAt={order.rentalExpiresAt}
              hasRental={order.items.some((i) => i.saleKind === "rental")}
              messages={messages.map(
                ({ id, name, body, categorySlug, fulfillmentStatus }) => ({
                  id,
                  name,
                  body,
                  categorySlug,
                  fulfillmentStatus,
                }),
              )}
              targets={targets}
              notice={{
                state: order.state,
                whatsapp: whatsappDigits(order.customerPhone),
                customerName: order.customerName,
                orderNumber: order.orderNumber,
                storeName: identity.name,
              }}
            />
          )}
        </div>

        <aside className="space-y-4">
          <section className="adm-card space-y-2 p-5 text-sm">
            <h2 className="font-bold">العميل</h2>
            <p>{order.customerName}</p>
            {contact.map((row) => (
              <p key={row.label} className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-bone/60">{row.label}</span>
                <bdi dir="ltr" className="break-all">
                  {row.value}
                </bdi>
                <CopyButton value={row.value} />
              </p>
            ))}
            <AnswerList answers={order.answers} />
            {order.customerNotes && (
              <p className="whitespace-pre-line break-words rounded-lg bg-tag/10 p-3 text-tag">
                {order.customerNotes}
              </p>
            )}
          </section>

          <section className="adm-card space-y-2 p-5 text-sm">
            <h2 className="font-bold">المبلغ</h2>
            <p className="text-lg font-bold">
              {formatMoney(order.totalMinor, order.currency)}
            </p>
            {order.currency !== BASE_CURRENCY && (
              <p className="text-xs text-bone/60">
                بالعملة الأساسية:{" "}
                {formatMoney(order.subtotalBaseMinor, BASE_CURRENCY)}
              </p>
            )}
            <p className="text-xs text-bone/60">
              {formatOrderArabicDate(order.createdAt)}
            </p>
            <Link
              href={`/orders/${order.id}`}
              className="inline-block text-xs font-bold text-lilac hover:underline"
            >
              عرض صفحة الطلب كما يراها العميل
            </Link>
          </section>

          {order.status === "pending_payment" && (
            <form action={cancelUnpaidOrderAdminAction}>
              <input type="hidden" name="orderId" value={order.id} />
              <ConfirmButton
                label="إلغاء الطلب وإرجاع المخزون"
                question="لا يمكن التراجع عن الإلغاء."
                confirmLabel="نعم، ألغِ الطلب"
              />
            </form>
          )}
        </aside>
      </div>
    </>
  );
}
