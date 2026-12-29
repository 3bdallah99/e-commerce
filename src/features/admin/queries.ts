import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  isNotNull,
  isNull,
  lte,
  not,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import { categories, orderItems, orders, products } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import type { ProductField } from "@/features/catalog/field-answers";
import { isOnSale, listProductFields } from "@/features/catalog/queries";
import { toLatinDigits } from "@/lib/arabic";
import { BASE_CURRENCY, CURRENCIES, type Currency } from "@/lib/money";
import { requireAdminSession } from "./auth";
import {
  getOrderState,
  ORDER_FILTERS,
  type OrderFilter,
  type OrderState,
} from "./order-state";

export const PAGE_SIZE = 25;
export const LOW_STOCK = 3;

function toSavedCurrency(code: string): Currency {
  return (CURRENCIES as readonly string[]).includes(code)
    ? (code as Currency)
    : BASE_CURRENCY;
}

/** A "contains" pattern in which % and _ are ordinary characters. */
function containsPattern(q: string) {
  return `%${toLatinDigits(q)
    .trim()
    .replace(/[\\%_]/g, "\\$&")}%`;
}

/** The same rules as `getOrderState`, for the database. */
const STATE_CONDITIONS: Record<OrderState, SQL> = {
  cancelled: sql`${orders.status} = 'cancelled'`,
  issue: sql`${orders.status} <> 'cancelled' and ${orders.fulfillmentStatus} = 'issue'`,
  unpaid: sql`${orders.status} not in ('cancelled', 'paid') and ${orders.fulfillmentStatus} <> 'issue'`,
  done: sql`${orders.status} = 'paid' and ${orders.fulfillmentStatus} = 'fulfilled'`,
  processing: sql`${orders.status} = 'paid' and ${orders.fulfillmentStatus} = 'processing'`,
  ready: sql`${orders.status} = 'paid' and ${orders.fulfillmentStatus} not in ('issue', 'fulfilled', 'processing')`,
};

export async function countOrdersByState() {
  await requireAdminSession();
  const rows = await db
    .select({
      status: orders.status,
      fulfillmentStatus: orders.fulfillmentStatus,
      total: count(),
    })
    .from(orders)
    .groupBy(orders.status, orders.fulfillmentStatus);

  const counts: Record<OrderState, number> = {
    ready: 0,
    processing: 0,
    issue: 0,
    unpaid: 0,
    done: 0,
    cancelled: 0,
  };
  for (const row of rows) {
    counts[getOrderState(row.status, row.fulfillmentStatus)] += row.total;
  }
  return counts;
}

/** One page of orders. A search looks through every order, whatever the filter. */
export async function listOrders({
  filter,
  q,
  page,
}: {
  filter: OrderFilter;
  q: string;
  page: number;
}) {
  await requireAdminSession();

  let where: SQL | undefined;
  if (q) {
    const pattern = containsPattern(q);
    where = or(
      ilike(orders.orderNumber, pattern),
      ilike(orders.customerName, pattern),
      ilike(orders.customerEmail, pattern),
      ilike(orders.customerPhone, pattern),
      ilike(orders.paymentReference, pattern),
      // What the customer filled in, for the order or for one product.
      sql`exists (select 1 from jsonb_array_elements(${orders.answers}) as answer where answer->>'value' ilike ${pattern})`,
      exists(
        db
          .select({ one: sql`1` })
          .from(orderItems)
          .where(
            and(
              eq(orderItems.orderId, orders.id),
              or(
                ilike(orderItems.productName, pattern),
                sql`exists (select 1 from jsonb_array_elements(${orderItems.answers}) as answer where answer->>'value' ilike ${pattern})`,
              ),
            ),
          ),
      ),
    );
  } else if (filter !== "all") {
    where = or(
      ...ORDER_FILTERS[filter].states.map(
        (state) => sql`(${STATE_CONDITIONS[state]})`,
      ),
    );
  }

  // Work that has waited longest comes first; everything else is newest first.
  const direction = !q && filter === "todo" ? asc : desc;
  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      fulfillmentStatus: orders.fulfillmentStatus,
      customerName: orders.customerName,
      customerEmail: orders.customerEmail,
      currency: orders.currency,
      totalMinor: orders.totalMinor,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(where)
    .orderBy(direction(orders.createdAt), direction(orders.id))
    // One more than a page tells us whether there is a next page.
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  const visible = rows.slice(0, PAGE_SIZE);
  const itemRows =
    visible.length === 0
      ? []
      : await db
          .select({
            orderId: orderItems.orderId,
            productName: orderItems.productName,
            quantity: orderItems.quantity,
          })
          .from(orderItems)
          .where(
            inArray(
              orderItems.orderId,
              visible.map((row) => row.id),
            ),
          )
          .orderBy(asc(orderItems.productName));

  return {
    hasNext: rows.length > PAGE_SIZE,
    orders: visible.map((row) => ({
      ...row,
      currency: toSavedCurrency(row.currency),
      state: getOrderState(row.status, row.fulfillmentStatus),
      items: itemRows.filter((item) => item.orderId === row.id),
    })),
  };
}

export async function getOrder(id: string) {
  await requireAdminSession();
  if (!isValidUuid(id)) return null;

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, id))
    .limit(1);
  if (!order) return null;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, id))
    .orderBy(asc(orderItems.productName));

  // The key customers open the order with has no use here.
  const { accessTokenHash: _, ...rest } = order;
  return {
    ...rest,
    currency: toSavedCurrency(order.currency),
    state: getOrderState(order.status, order.fulfillmentStatus),
    items,
  };
}

export const PRODUCT_FILTERS = {
  current: "الكل",
  visible: "ظاهرة في المتجر",
  hidden: "مخفية ومسودات",
  low: "مخزون منخفض",
  archived: "المؤرشفة",
} as const;

export type ProductFilter = keyof typeof PRODUCT_FILTERS;

export function parseProductFilter(raw: unknown): ProductFilter {
  return typeof raw === "string" && Object.hasOwn(PRODUCT_FILTERS, raw)
    ? (raw as ProductFilter)
    : "current";
}

const PRODUCT_CONDITIONS: Record<ProductFilter, SQL | undefined> = {
  current: isNull(products.archivedAt),
  visible: isOnSale,
  hidden: and(isNull(products.archivedAt), not(isOnSale)),
  low: and(isOnSale, lte(products.stock, LOW_STOCK)),
  archived: isNotNull(products.archivedAt),
};

export async function countLowStockProducts() {
  await requireAdminSession();
  return db.$count(products, PRODUCT_CONDITIONS.low);
}

export async function listProducts({
  filter,
  category,
  q,
  page,
}: {
  filter: ProductFilter;
  /** The slug of a category, to see only its products. */
  category?: string;
  q: string;
  page: number;
}) {
  await requireAdminSession();

  const pattern = containsPattern(q);
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      categoryName: categories.name,
      categoryHidden: categories.hidden,
      gameTitle: products.gameTitle,
      imageUrl: products.imageUrl,
      priceMinor: products.priceMinor,
      stock: products.stock,
      active: products.active,
      featured: products.featured,
      archivedAt: products.archivedAt,
    })
    .from(products)
    .innerJoin(categories, eq(products.serviceType, categories.slug))
    .where(
      and(
        PRODUCT_CONDITIONS[filter],
        category ? eq(products.serviceType, category) : undefined,
        q
          ? or(
              ilike(products.name, pattern),
              ilike(products.gameTitle, pattern),
              ilike(products.slug, pattern),
            )
          : undefined,
      ),
    )
    .orderBy(
      // Sold out and nearly sold out products first when looking for them.
      ...(filter === "low" ? [asc(products.stock)] : []),
      desc(products.active),
      desc(products.createdAt),
      asc(products.id),
    )
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  return {
    hasNext: rows.length > PAGE_SIZE,
    products: rows.slice(0, PAGE_SIZE),
  };
}

export type AdminProduct = typeof products.$inferSelect & {
  fields: ProductField[];
};

export async function getProduct(id: string): Promise<AdminProduct | null> {
  await requireAdminSession();
  if (!isValidUuid(id)) return null;

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!product) return null;

  const fields = await listProductFields([id]);
  return { ...product, fields: fields.get(id) ?? [] };
}
