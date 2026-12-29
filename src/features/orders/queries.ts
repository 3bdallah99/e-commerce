import { asc, desc, eq, inArray, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import {
  type CategoryColor,
  type OrderAnswer,
  orderItems,
  orders,
} from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { getServerSession, isAdminRole } from "@/lib/auth";
import { BASE_CURRENCY, CURRENCIES, type Currency } from "@/lib/money";
import {
  isAuthorizedForOrder,
  ORDER_TOKENS_COOKIE,
  parseOrderTokensCookie,
} from "./access";

function toSavedCurrency(code: string): Currency {
  return (CURRENCIES as readonly string[]).includes(code)
    ? (code as Currency)
    : BASE_CURRENCY;
}

export type LoadedOrder = {
  id: string;
  orderNumber: string;
  status: string;
  fulfillmentStatus: string;
  fulfillmentNote: string;
  rentalExpiresAt: Date | null;
  fulfilledAt: Date | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes: string;
  answers: OrderAnswer[];
  currency: Currency;
  /** The same amount in the base currency, as saved on the order. */
  subtotalBaseMinor: number;
  subtotalMinor: number;
  totalMinor: number;
  createdAt: Date;
  items: Array<{
    id: string;
    productSlug: string;
    productName: string;
    categoryBadge: string;
    categoryColor: CategoryColor;
    platform: string;
    deliveryLabel: string;
    rentalDuration: string | null;
    imageUrl: string | null;
    answers: OrderAnswer[];
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
  }>;
};

export type OrderLookupResult =
  | { kind: "not_found" }
  | { kind: "verify_required"; orderId: string }
  | { kind: "authorized"; order: LoadedOrder };

export async function getOrderForViewer(
  rawOrderId: string,
): Promise<OrderLookupResult> {
  const orderId = rawOrderId.trim().toLowerCase();
  if (!isValidUuid(orderId)) return { kind: "not_found" };

  const [[orderRow], session, cookieStore] = await Promise.all([
    db.select().from(orders).where(eq(orders.id, orderId)).limit(1),
    getServerSession(),
    cookies(),
  ]);

  if (!orderRow) return { kind: "not_found" };

  const ownsViaAccount = Boolean(
    session && orderRow.userId && orderRow.userId === session.user.id,
  );
  const ownsViaAdmin = Boolean(session && isAdminRole(session.user.role));

  const tokenMap = parseOrderTokensCookie(
    cookieStore.get(ORDER_TOKENS_COOKIE)?.value,
  );
  const candidateToken = tokenMap[orderId];
  const ownsViaCookie = isAuthorizedForOrder(
    candidateToken,
    orderId,
    orderRow.accessTokenHash,
  );

  if (!ownsViaAccount && !ownsViaAdmin && !ownsViaCookie) {
    return { kind: "verify_required", orderId };
  }

  const lines = await db
    .select({
      id: orderItems.id,
      productSlug: orderItems.productSlug,
      productName: orderItems.productName,
      categoryBadge: orderItems.categoryBadge,
      categoryColor: orderItems.categoryColor,
      platform: orderItems.platform,
      deliveryLabel: orderItems.deliveryLabel,
      rentalDuration: orderItems.rentalDuration,
      imageUrl: orderItems.imageUrl,
      answers: orderItems.answers,
      quantity: orderItems.quantity,
      unitPriceMinor: orderItems.unitPriceMinor,
      lineTotalMinor: orderItems.lineTotalMinor,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.productName));

  return {
    kind: "authorized",
    order: {
      id: orderRow.id,
      orderNumber: orderRow.orderNumber,
      status: orderRow.status,
      fulfillmentStatus: orderRow.fulfillmentStatus,
      fulfillmentNote: orderRow.fulfillmentNote,
      rentalExpiresAt: orderRow.rentalExpiresAt,
      fulfilledAt: orderRow.fulfilledAt,
      customerName: orderRow.customerName,
      customerEmail: orderRow.customerEmail,
      customerPhone: orderRow.customerPhone,
      customerNotes: orderRow.customerNotes,
      answers: orderRow.answers,
      currency: toSavedCurrency(orderRow.currency),
      subtotalBaseMinor: orderRow.subtotalBaseMinor,
      subtotalMinor: orderRow.subtotalMinor,
      totalMinor: orderRow.totalMinor,
      createdAt: orderRow.createdAt,
      items: lines,
    },
  };
}

export type AuthorizedOrderSummary = {
  id: string;
  orderNumber: string;
  status: string;
  fulfillmentStatus: string;
  rentalExpiresAt: Date | null;
  currency: Currency;
  totalMinor: number;
  createdAt: Date;
  totalUnits: number;
  previewItems: Array<{
    id: string;
    productName: string;
    serviceType: string;
    imageUrl: string | null;
    quantity: number;
  }>;
};

async function hydrateOrderSummaries(
  authorizedRows: Array<{
    id: string;
    orderNumber: string;
    status: string;
    fulfillmentStatus: string;
    rentalExpiresAt: Date | null;
    currency: string;
    totalMinor: number;
    createdAt: Date;
  }>,
): Promise<AuthorizedOrderSummary[]> {
  if (authorizedRows.length === 0) return [];

  const authorizedIds = authorizedRows.map((row) => row.id);
  const items = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productName: orderItems.productName,
      serviceType: orderItems.serviceType,
      imageUrl: orderItems.imageUrl,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(inArray(orderItems.orderId, authorizedIds))
    .orderBy(asc(orderItems.productName));

  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  return authorizedRows.map((row) => {
    const orderLines = itemsByOrder.get(row.id) ?? [];
    const totalUnits = orderLines.reduce((sum, line) => sum + line.quantity, 0);
    return {
      id: row.id,
      orderNumber: row.orderNumber,
      status: row.status,
      fulfillmentStatus: row.fulfillmentStatus,
      rentalExpiresAt: row.rentalExpiresAt,
      currency: toSavedCurrency(row.currency),
      totalMinor: row.totalMinor,
      createdAt: row.createdAt,
      totalUnits,
      previewItems: orderLines.slice(0, 3),
    };
  });
}

export async function listOrdersForAccount(
  userId: string,
): Promise<AuthorizedOrderSummary[]> {
  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      fulfillmentStatus: orders.fulfillmentStatus,
      rentalExpiresAt: orders.rentalExpiresAt,
      currency: orders.currency,
      totalMinor: orders.totalMinor,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));

  return hydrateOrderSummaries(rows);
}

export async function listAuthorizedOrdersForViewer(): Promise<
  AuthorizedOrderSummary[]
> {
  const [cookieStore, session] = await Promise.all([
    cookies(),
    getServerSession(),
  ]);
  const tokenMap = parseOrderTokensCookie(
    cookieStore.get(ORDER_TOKENS_COOKIE)?.value,
  );
  const candidateIds = Object.keys(tokenMap).filter(isValidUuid);
  const userId = session?.user.id;

  if (candidateIds.length === 0 && !userId) return [];

  const condition =
    candidateIds.length > 0 && userId
      ? or(inArray(orders.id, candidateIds), eq(orders.userId, userId))
      : userId
        ? eq(orders.userId, userId)
        : inArray(orders.id, candidateIds);

  const rows = await db
    .select({
      id: orders.id,
      userId: orders.userId,
      orderNumber: orders.orderNumber,
      status: orders.status,
      fulfillmentStatus: orders.fulfillmentStatus,
      rentalExpiresAt: orders.rentalExpiresAt,
      currency: orders.currency,
      totalMinor: orders.totalMinor,
      createdAt: orders.createdAt,
      accessTokenHash: orders.accessTokenHash,
    })
    .from(orders)
    .where(condition)
    .orderBy(desc(orders.createdAt));

  const authorizedRows = rows.filter(
    (row) =>
      Boolean(userId && row.userId === userId) ||
      isAuthorizedForOrder(
        tokenMap[row.id.toLowerCase()],
        row.id,
        row.accessTokenHash,
      ),
  );

  return hydrateOrderSummaries(authorizedRows);
}
