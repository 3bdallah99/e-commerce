import Link from "next/link";
import { signOutAction } from "@/features/accounts/actions";
import { BidiText } from "@/features/catalog/bidi-text";
import {
  getServiceBadge,
  getServiceBadgeStyle,
} from "@/features/catalog/categories";
import {
  ArrowBackIcon,
  ClockTimerIcon,
  ShieldCheckIcon,
} from "@/features/catalog/icons";
import { OrderAnswers } from "@/features/orders/order-answers";
import {
  formatOrderArabicDate,
  getFulfillmentStatusInfo,
  getOrderStatusInfo,
} from "@/features/orders/status";
import { BASE_CURRENCY, formatMoney } from "@/lib/money";
import { UiverseLoader } from "@/lib/uiverse-loader";
import {
  cancelUnpaidOrderAdminAction,
  quickAdjustProductAdminAction,
} from "./actions";
import { AdminOrderFulfillmentForm, AdminProductForm } from "./admin-forms";
import { resolveAdminPageAccess } from "./auth";
import { loadAdminDashboardData } from "./queries";

type AdminTab = "orders" | "catalog" | "new-product";
type OrderFilter = "all" | "unfulfilled" | "topups" | "rentals";

function parseTab(raw: string | string[] | undefined): AdminTab {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === "catalog" || val === "new-product") return val;
  return "orders";
}

function parseOrderFilter(raw: string | string[] | undefined): OrderFilter {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === "unfulfilled" || val === "topups" || val === "rentals") {
    return val;
  }
  return "all";
}

export function AdminDashboardSkeleton() {
  return <UiverseLoader label="جارٍ تحميل لوحة إدارة بلاي فولت…" />;
}

export async function AdminDashboardView({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const access = await resolveAdminPageAccess();

  if (access.kind === "forbidden") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="panel panel-raised tape space-y-5 p-7 text-center sm:p-10">
          <span className="stamp bg-hot text-sm text-bone">
            403 — صلاحيات غير كافية
          </span>
          <h1 className="font-display text-3xl text-bone sm:text-4xl">
            <span className="marker">هذه الصفحة مخصّصة لإدارة المتجر فقط</span>
          </h1>
          <p className="text-sm leading-relaxed text-bone/70">
            أنت مسجّل الدخول حالياً بالحساب{" "}
            <strong dir="ltr" className="font-mono text-lilac">
              {access.userEmail}
            </strong>{" "}
            وهو حساب عميل لا يملك صلاحية الوصول إلى لوحة الإدارة.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/account"
              className="btn-primary min-h-11 px-6 py-2.5 text-lg"
            >
              الذهاب إلى حسابي
            </Link>
            <Link href="/" className="btn-ghost min-h-11 px-5 py-2.5 text-base">
              العودة للمتجر
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [params, { products, orders }] = await Promise.all([
    searchParams,
    loadAdminDashboardData(),
  ]);

  const activeTab = parseTab(params.tab);
  const orderFilter = parseOrderFilter(params.filter);

  const unfulfilledCount = orders.filter(
    (o) => o.status !== "cancelled" && o.fulfillmentStatus !== "fulfilled",
  ).length;
  const pendingTopupsCount = orders.filter(
    (o) =>
      o.hasTopup &&
      o.status !== "cancelled" &&
      o.fulfillmentStatus !== "fulfilled",
  ).length;
  const pendingRentalsCount = orders.filter(
    (o) =>
      o.hasRental &&
      o.status !== "cancelled" &&
      o.fulfillmentStatus !== "fulfilled",
  ).length;
  const lowStockCount = products.filter((p) => p.active && p.stock <= 3).length;

  const filteredOrders = orders.filter((order) => {
    if (orderFilter === "unfulfilled") {
      return (
        order.status !== "cancelled" && order.fulfillmentStatus !== "fulfilled"
      );
    }
    if (orderFilter === "topups") return order.hasTopup;
    if (orderFilter === "rentals") return order.hasRental;
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-3.5 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Admin Header */}
      <header className="panel panel-raised tape p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="stamp inline-flex items-center gap-1 bg-tag text-xs text-ink">
                <ShieldCheckIcon className="h-3.5 w-3.5" />
                <span>لوحة الإدارة والعمليات</span>
              </span>
              <span
                dir="ltr"
                className="font-mono text-xs font-semibold text-bone/65"
              >
                {access.session.user.email}
              </span>
            </div>

            <h1 className="font-display text-2xl text-bone sm:text-4xl">
              <span className="marker">إدارة بلاي فولت الرقمية</span>
            </h1>
            <p className="text-xs text-bone/65 sm:text-sm">
              إدارة المنتجات والمخزون، وشحن معرّفات اللاعبين، وتسليم الحسابات
              المستأجرة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className="btn-ghost min-h-10 px-3.5 py-1.5 text-sm">
              <ArrowBackIcon className="h-3.5 w-3.5" />
              <span>واجهة المتجر</span>
            </Link>
            <Link
              href="/account"
              className="btn-ghost min-h-10 px-3.5 py-1.5 text-sm"
            >
              حسابي
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="btn-ghost min-h-10 px-3.5 py-1.5 text-sm hover:border-hot hover:text-hot"
              >
                خروج
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* KPI Summary Tiles */}
      <section
        aria-label="ملخص العمليات"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
      >
        <div className="panel p-4">
          <span className="text-xs font-semibold text-bone/60">
            طلبات بانتظار التنفيذ
          </span>
          <p className="mt-1 font-display text-3xl text-tag">
            {unfulfilledCount}
          </p>
          <span className="text-[11px] text-bone/50">
            من أصل {orders.length} طلب مسجّل
          </span>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-semibold text-bone/60">
            شحن معرّفات (Top-Ups)
          </span>
          <p className="mt-1 font-display text-3xl text-lilac">
            {pendingTopupsCount}
          </p>
          <span className="text-[11px] text-bone/50">
            بانتظار شحن Player ID
          </span>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-semibold text-bone/60">
            تأجير حسابات مطلوب
          </span>
          <p className="mt-1 font-display text-3xl text-ok">
            {pendingRentalsCount}
          </p>
          <span className="text-[11px] text-bone/50">
            بانتظار تسليم بيانات الحساب
          </span>
        </div>

        <div className="panel p-4">
          <span className="text-xs font-semibold text-bone/60">
            تنبيهات انخفاض المخزون
          </span>
          <p
            className={`mt-1 font-display text-3xl ${
              lowStockCount > 0 ? "text-hot" : "text-ok"
            }`}
          >
            {lowStockCount}
          </p>
          <span className="text-[11px] text-bone/50">
            منتجات نشطة بكمية 3 أو أقل
          </span>
        </div>
      </section>

      {/* Primary Workspace Tabs */}
      <nav
        aria-label="أقسام لوحة الإدارة"
        className="flex flex-wrap items-center gap-2.5"
      >
        <Link
          href="/admin?tab=orders"
          data-active={activeTab === "orders"}
          className="chip min-h-11 px-4 py-2 text-sm sm:text-base"
        >
          <span>طابور الشحن وتأجير الحسابات ({orders.length})</span>
        </Link>
        <Link
          href="/admin?tab=catalog"
          data-active={activeTab === "catalog"}
          className="chip min-h-11 px-4 py-2 text-sm sm:text-base"
        >
          <span>المنتجات والمخزون ({products.length})</span>
        </Link>
        <Link
          href="/admin?tab=new-product"
          data-active={activeTab === "new-product"}
          className="chip min-h-11 px-4 py-2 text-sm sm:text-base"
        >
          <span>+ إضافة منتج أو باقة جديدة</span>
        </Link>
      </nav>

      {/* TAB 1: ORDERS, PLAYER IDs & RENTAL FULFILLMENT */}
      {activeTab === "orders" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "all", label: "كل الطلبات" },
                { key: "unfulfilled", label: "تحتاج تنفيذ" },
                { key: "topups", label: "شحن عملات" },
                { key: "rentals", label: "تأجير حسابات" },
              ] as const
            ).map((f) => (
              <Link
                key={f.key}
                href={`/admin?tab=orders&filter=${f.key}`}
                data-active={orderFilter === f.key}
                className="chip min-h-9 px-3.5 py-1.5 text-xs sm:text-sm"
              >
                {f.label}
              </Link>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="panel p-8 text-center">
              <p className="font-display text-2xl text-bone">
                لا توجد طلبات ضمن هذا الفلتر حالياً
              </p>
              <p className="mt-1 text-xs text-bone/60">
                ستظهر طلبات الشحن والألعاب والحسابات المستأجرة هنا فور إرسالها.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {filteredOrders.map((order) => {
                const payStatus = getOrderStatusInfo(order.status);
                const fulfillStatus = getFulfillmentStatusInfo(
                  order.fulfillmentStatus,
                );

                return (
                  <li key={order.id} className="panel space-y-4 p-4 sm:p-6">
                    {/* Top Metadata Bar */}
                    <div className="stitch-b flex flex-wrap items-start justify-between gap-3 pb-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/orders/${order.id}`}
                            dir="ltr"
                            className="rounded-md border-2 border-bone/25 bg-ink px-2.5 py-0.5 font-mono text-xs font-bold text-tag hover:border-lilac"
                          >
                            {order.orderNumber}
                          </Link>
                          <span
                            className={`stamp text-xs ${payStatus.stampStyle}`}
                          >
                            {payStatus.badge}
                          </span>
                          <span
                            className={`stamp text-xs ${fulfillStatus.stampStyle}`}
                          >
                            {fulfillStatus.badge}
                          </span>
                          {order.hasTopup && (
                            <span className="rounded bg-brand/30 px-2 py-0.5 text-[11px] font-bold text-lilac">
                              يتضمن شحن عملات
                            </span>
                          )}
                          {order.hasRental && (
                            <span className="rounded bg-tag/20 px-2 py-0.5 text-[11px] font-bold text-tag">
                              يتضمن تأجير حساب
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-bone/75">
                          العميل:{" "}
                          <strong className="text-bone">
                            {order.customerName}
                          </strong>{" "}
                          •{" "}
                          <span
                            dir="ltr"
                            className="font-mono font-semibold text-lilac"
                          >
                            {order.customerEmail}
                          </span>
                          {order.customerPhone && (
                            <>
                              {" "}
                              •{" "}
                              <span
                                dir="ltr"
                                className="font-mono text-bone/80"
                              >
                                {order.customerPhone}
                              </span>
                            </>
                          )}
                        </p>

                        {order.customerNotes && (
                          <p className="text-xs text-tag">
                            ملاحظة العميل: {order.customerNotes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1.5">
                        <span className="price-tag text-xl">
                          {formatMoney(order.totalMinor, order.currency)}
                        </span>
                        <span className="text-[11px] text-bone/55">
                          الأساس:{" "}
                          {formatMoney(order.subtotalBaseMinor, BASE_CURRENCY)}{" "}
                          • {formatOrderArabicDate(order.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Ordered Items List */}
                    <ul className="divide-y divide-bone/10 text-xs">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`stamp text-[10px] ${getServiceBadgeStyle(item.serviceType)}`}
                            >
                              {getServiceBadge(item.serviceType)}
                            </span>
                            <span className="font-bold text-bone">
                              <BidiText text={item.productName} />
                            </span>
                            <span className="text-bone/60">
                              × {item.quantity} (
                              <BidiText text={item.platform} />)
                            </span>
                            {item.rentalDuration && (
                              <span className="inline-flex items-center gap-1 font-bold text-tag">
                                <ClockTimerIcon className="h-3 w-3" />
                                <span>{item.rentalDuration}</span>
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-bone">
                            {formatMoney(item.lineTotalMinor, order.currency)}
                          </span>
                          <div className="w-full">
                            <OrderAnswers answers={item.answers} canCopy />
                          </div>
                        </li>
                      ))}
                    </ul>

                    {/* Fulfillment & Player ID Workbench */}
                    {order.status !== "cancelled" && (
                      <AdminOrderFulfillmentForm
                        orderId={order.id}
                        orderStatus={order.status}
                        initialFulfillmentStatus={order.fulfillmentStatus}
                        initialFulfillmentNote={order.fulfillmentNote}
                        initialRentalExpiresAt={order.rentalExpiresAt}
                        hasTopup={order.hasTopup}
                        hasRental={order.hasRental}
                      />
                    )}

                    {order.status === "pending_payment" && (
                      <div className="flex justify-end">
                        <form action={cancelUnpaidOrderAdminAction}>
                          <input
                            type="hidden"
                            name="orderId"
                            value={order.id}
                          />
                          <button
                            type="submit"
                            className="btn-ghost min-h-9 px-3.5 py-1.5 text-xs hover:border-hot hover:text-hot"
                          >
                            إلغاء الطلب غير المدفوع وإرجاع المخزون
                          </button>
                        </form>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* TAB 2: CATALOG & STOCK MANAGEMENT */}
      {activeTab === "catalog" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl text-tag sm:text-3xl">
              الكتالوج الرقمي وإدارة المخزون ({products.length})
            </h2>
            <Link
              href="/admin?tab=new-product"
              className="btn-brand min-h-10 px-4 py-2 text-base"
            >
              + إضافة منتج جديد
            </Link>
          </div>

          <ul className="space-y-3.5">
            {products.map((product) => (
              <li
                key={product.id}
                className={`panel space-y-3.5 p-4 sm:p-5 ${
                  product.active ? "" : "opacity-65"
                }`}
              >
                <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <div className="paper h-20 w-15 shrink-0 -rotate-1 p-0.5">
                      <div className="h-full w-full overflow-hidden rounded-[0.15rem] bg-ink-3">
                        {product.imageUrl && (
                          // biome-ignore lint/performance/noImgElement: Admin catalog thumbnail
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`stamp text-[11px] ${getServiceBadgeStyle(product.serviceType)}`}
                        >
                          {getServiceBadge(product.serviceType)}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                            product.active
                              ? "bg-ok/15 text-ok"
                              : "bg-hot/15 text-hot"
                          }`}
                        >
                          {product.active ? "نشط في المتجر" : "مخفي / مؤرشف"}
                        </span>
                        {product.featured && (
                          <span className="rounded bg-tag/20 px-2 py-0.5 text-[11px] font-bold text-tag">
                            مميز في البطل
                          </span>
                        )}
                        <span
                          dir="ltr"
                          className="font-mono text-[11px] text-bone/50"
                        >
                          /{product.slug}
                        </span>
                      </div>

                      <Link
                        href={`/products/${product.slug}`}
                        className="block text-sm font-bold text-bone hover:text-lilac sm:text-base"
                      >
                        <BidiText text={product.name} />
                      </Link>

                      <p className="text-xs text-bone/65">
                        السعر الأساسي:{" "}
                        <strong className="text-tag">
                          {formatMoney(product.priceMinor, BASE_CURRENCY)}
                        </strong>{" "}
                        • المنصة: <BidiText text={product.platform} />
                        {product.rentalDuration
                          ? ` • ${product.rentalDuration}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  {/* Quick Inline Stock & Visibility Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <form
                      action={quickAdjustProductAdminAction}
                      className="inline-flex items-center gap-1.5"
                    >
                      <input
                        type="hidden"
                        name="productId"
                        value={product.id}
                      />
                      <input type="hidden" name="mode" value="set-stock" />
                      <label
                        htmlFor={`quick-stock-${product.id}`}
                        className="text-xs font-bold text-bone/70"
                      >
                        المخزون:
                      </label>
                      <input
                        id={`quick-stock-${product.id}`}
                        name="stock"
                        type="number"
                        min={0}
                        step={1}
                        dir="ltr"
                        defaultValue={product.stock}
                        className={`field h-10 w-20 px-2.5 text-center font-mono text-base sm:text-sm ${
                          product.stock <= 3 ? "border-hot/60 text-hot" : ""
                        }`}
                      />
                      <button
                        type="submit"
                        className="btn-brand min-h-10 px-3 py-1.5 text-sm"
                      >
                        حفظ
                      </button>
                    </form>

                    <form action={quickAdjustProductAdminAction}>
                      <input
                        type="hidden"
                        name="productId"
                        value={product.id}
                      />
                      <input
                        type="hidden"
                        name="mode"
                        value="toggle-featured"
                      />
                      <button
                        type="submit"
                        className="btn-ghost min-h-10 px-3 py-1.5 text-xs"
                      >
                        {product.featured ? "إلغاء التمييز" : "تمييز بالواجهة"}
                      </button>
                    </form>

                    <form action={quickAdjustProductAdminAction}>
                      <input
                        type="hidden"
                        name="productId"
                        value={product.id}
                      />
                      <input type="hidden" name="mode" value="toggle-active" />
                      <button
                        type="submit"
                        className="btn-ghost min-h-10 px-3 py-1.5 text-xs hover:border-tag hover:text-tag"
                      >
                        {product.active ? "إخفاء" : "إظهار"}
                      </button>
                    </form>
                  </div>
                </div>

                {/* Full Expandable Product Editor */}
                <details className="rounded-xl border border-bone/15 bg-ink/60">
                  <summary className="cursor-pointer px-4 py-2.5 text-xs font-bold text-lilac hover:text-tag">
                    تعديل كامل تفاصيل العرض والسعر والصور
                  </summary>
                  <div className="stitch-t p-4">
                    <AdminProductForm product={product} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* TAB 3: CREATE NEW PRODUCT */}
      {activeTab === "new-product" && (
        <section className="panel panel-raised space-y-5 p-5 sm:p-8">
          <div>
            <span className="stamp bg-brand text-xs text-bone">عرض جديد</span>
            <h2 className="mt-2 font-display text-2xl text-bone sm:text-3xl">
              إضافة باقة شحن أو لعبة أو حساب للإيجار
            </h2>
            <p className="mt-1 text-xs text-bone/65">
              تُحفظ الأسعار بالريال السعودي كوحدات صحيحة (هللات) وتُحوّل تلقائياً
              لعملة كل زائر في الواجهة.
            </p>
          </div>

          <AdminProductForm />
        </section>
      )}
    </div>
  );
}
