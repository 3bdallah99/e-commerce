import Link from "next/link";
import { BidiText } from "@/features/catalog/bidi-text";
import { formatOrderArabicDate } from "@/features/orders/status";
import { formatMoney } from "@/lib/money";
import { resolveAdminPageAccess } from "./auth";
import {
  Pager,
  parseListParams,
  type RawSearchParams,
  SearchForm,
  SearchNotice,
} from "./list-controls";
import { OrderTabs } from "./order-settings/tabs";
import {
  ORDER_FILTERS,
  ORDER_STATES,
  type OrderFilter,
  type OrderState,
  parseOrderFilter,
} from "./order-state";
import {
  countLowStockProducts,
  countOrdersByState,
  listOrders,
} from "./queries";

const COLUMNS =
  "md:grid md:grid-cols-[11rem_1fr_1.4fr_7rem_7.5rem] md:items-center md:gap-3";

export function OrderStateTag({ state }: { state: OrderState }) {
  const { label, tone } = ORDER_STATES[state];
  return <span className={`adm-tag ${tone}`}>{label}</span>;
}

export async function OrdersView({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const params = await searchParams;
  const { q, page } = parseListParams(params);
  const filter = parseOrderFilter(params.filter);
  const [counts, lowStock, { orders, hasNext }] = await Promise.all([
    countOrdersByState(),
    countLowStockProducts(),
    listOrders({ filter, q, page }),
  ]);

  const countFor = (key: OrderFilter) =>
    ORDER_FILTERS[key].states.reduce((sum, state) => sum + counts[state], 0);

  const tiles = [
    {
      label: "جاهزة للتنفيذ",
      value: counts.ready + counts.processing,
      href: "/admin?filter=todo",
      tone: "text-tag",
    },
    {
      label: "تحتاج مراجعة",
      value: counts.issue,
      href: "/admin?filter=issue",
      tone: "text-hot",
    },
    {
      label: "بانتظار الدفع",
      value: counts.unpaid,
      href: "/admin?filter=unpaid",
      tone: "text-bone",
    },
    {
      label: "مخزون منخفض",
      value: lowStock,
      href: "/admin/products?filter=low",
      tone: lowStock > 0 ? "text-hot" : "text-bone",
    },
  ];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">الطلبات</h1>
        <SearchForm
          action="/admin"
          q={q}
          label="رقم الطلب أو العميل أو معرّف اللاعب"
        />
      </div>

      <OrderTabs />

      <ul className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {tiles.map((tile) => (
          <li key={tile.label}>
            <Link
              href={tile.href}
              className="adm-card block px-4 py-3 hover:border-lilac"
            >
              <span className="block text-xs text-bone/65">{tile.label}</span>
              <span className={`text-2xl font-bold ${tile.tone}`}>
                {tile.value}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {q ? (
        <SearchNotice q={q} href="/admin" />
      ) : (
        <nav aria-label="تصفية الطلبات" className="mb-4 flex flex-wrap gap-2">
          {(Object.keys(ORDER_FILTERS) as OrderFilter[]).map((key) => (
            <Link
              key={key}
              href={`/admin?filter=${key}`}
              aria-current={key === filter ? "true" : undefined}
              className="adm-btn"
            >
              {ORDER_FILTERS[key].label}
              <span className="text-xs text-bone/60">{countFor(key)}</span>
            </Link>
          ))}
        </nav>
      )}

      {orders.length === 0 ? (
        <div className="adm-card p-8 text-center text-sm text-bone/70">
          {q
            ? "لا توجد طلبات مطابقة."
            : filter === "todo"
              ? "لا يوجد طلب مدفوع بانتظارك الآن."
              : "لا توجد طلبات هنا."}
        </div>
      ) : (
        <div className="adm-card overflow-hidden">
          <div
            aria-hidden="true"
            className={`hidden border-b border-bone/12 px-4 py-2.5 text-xs text-bone/60 ${COLUMNS}`}
          >
            <span>الطلب</span>
            <span>العميل</span>
            <span>المطلوب</span>
            <span>المبلغ</span>
            <span>الحالة</span>
          </div>
          <ul className="divide-y divide-bone/8">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/admin/orders/${order.id}`}
                  className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-3 text-sm hover:bg-ink-3 focus-visible:bg-ink-3 ${COLUMNS}`}
                >
                  <span className="min-w-0">
                    <bdi dir="ltr" className="font-semibold text-lilac">
                      {order.orderNumber}
                    </bdi>
                    <span className="block text-xs text-bone/60">
                      {formatOrderArabicDate(order.createdAt)}
                    </span>
                  </span>
                  <span className="order-last w-full min-w-0 md:order-none md:w-auto">
                    <span className="block truncate">{order.customerName}</span>
                    <span
                      dir="ltr"
                      className="hidden truncate text-end text-xs text-bone/60 md:block"
                    >
                      {order.customerEmail}
                    </span>
                  </span>
                  <span className="order-last w-full min-w-0 text-bone/85 md:order-none md:w-auto">
                    {order.items.map((item, index) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: the lines of a saved order never change
                        key={index}
                        className="block truncate"
                      >
                        <BidiText text={item.productName} />
                        {item.quantity > 1 && ` × ${item.quantity}`}
                      </span>
                    ))}
                  </span>
                  <span className="font-semibold">
                    {formatMoney(order.totalMinor, order.currency)}
                  </span>
                  <span>
                    <OrderStateTag state={order.state} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pager
        path="/admin"
        params={q ? { q } : { filter }}
        page={page}
        hasNext={hasNext}
      />
    </>
  );
}
