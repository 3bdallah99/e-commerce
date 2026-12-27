import { asc, desc, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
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
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  playerAccountId: string;
  customerNotes: string;
  currency: Currency;
  subtotalMinor: number;
  totalMinor: number;
  createdAt: Date;
  items: Array<{
    id: string;
    productSlug: string;
    productName: string;
    serviceType: string;
    platform: string;
    deliveryLabel: string;
    rentalDuration: string | null;
    imageUrl: string | null;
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

  const [orderRow] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!orderRow) return { kind: "not_found" };

  const cookieStore = await cookies();
  const tokenMap = parseOrderTokensCookie(
    cookieStore.get(ORDER_TOKENS_COOKIE)?.value,
  );
  const candidateToken = tokenMap[orderId];

  if (
    !isAuthorizedForOrder(candidateToken, orderId, orderRow.accessTokenHash)
  ) {
    return { kind: "verify_required", orderId };
  }

  const lines = await db
    .select({
      id: orderItems.id,
      productSlug: orderItems.productSlug,
      productName: orderItems.productName,
      serviceType: orderItems.serviceType,
      platform: orderItems.platform,
      deliveryLabel: orderItems.deliveryLabel,
      rentalDuration: orderItems.rentalDuration,
      imageUrl: orderItems.imageUrl,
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
      customerName: orderRow.customerName,
      customerEmail: orderRow.customerEmail,
      customerPhone: orderRow.customerPhone,
      playerAccountId: orderRow.playerAccountId,
      customerNotes: orderRow.customerNotes,
      currency: toSavedCurrency(orderRow.currency),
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

export async function listAuthorizedOrdersForViewer(): Promise<
  AuthorizedOrderSummary[]
> {
  const cookieStore = await cookies();
  const tokenMap = parseOrderTokensCookie(
    cookieStore.get(ORDER_TOKENS_COOKIE)?.value,
  );
  const candidateIds = Object.keys(tokenMap).filter(isValidUuid);
  if (candidateIds.length === 0) return [];

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      currency: orders.currency,
      totalMinor: orders.totalMinor,
      createdAt: orders.createdAt,
      accessTokenHash: orders.accessTokenHash,
    })
    .from(orders)
    .where(inArray(orders.id, candidateIds))
    .orderBy(desc(orders.createdAt));

  const authorizedRows = rows.filter((row) =>
    isAuthorizedForOrder(
      tokenMap[row.id.toLowerCase()],
      row.id,
      row.accessTokenHash,
    ),
  );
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
      currency: toSavedCurrency(row.currency),
      totalMinor: row.totalMinor,
      createdAt: row.createdAt,
      totalUnits,
      previewItems: orderLines.slice(0, 3),
    };
  });
}
