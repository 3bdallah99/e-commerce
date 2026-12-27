import { asc, desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import { type OrderAnswer, orderItems, orders, products } from "@/db/schema";
import type { ProductField } from "@/features/catalog/field-answers";
import { listProductFields } from "@/features/catalog/queries";
import { BASE_CURRENCY, CURRENCIES, type Currency } from "@/lib/money";
import { requireAdminSession } from "./auth";

function toSavedCurrency(code: string): Currency {
  return (CURRENCIES as readonly string[]).includes(code)
    ? (code as Currency)
    : BASE_CURRENCY;
}

export type AdminOrderRecord = {
  id: string;
  orderNumber: string;
  userId: string | null;
  status: string;
  fulfillmentStatus: string;
  fulfillmentNote: string;
  rentalExpiresAt: Date | null;
  fulfilledAt: Date | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes: string;
  currency: Currency;
  subtotalBaseMinor: number;
  totalMinor: number;
  createdAt: Date;
  hasTopup: boolean;
  hasRental: boolean;
  items: Array<{
    id: string;
    productId: string;
    productSlug: string;
    productName: string;
    serviceType: string;
    platform: string;
    rentalDuration: string | null;
    answers: OrderAnswer[];
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
  }>;
};

export type AdminProductRecord = typeof products.$inferSelect & {
  fields: ProductField[];
};

export async function loadAdminDashboardData(): Promise<{
  products: AdminProductRecord[];
  orders: AdminOrderRecord[];
}> {
  await requireAdminSession();

  const [productRows, orderRows] = await Promise.all([
    db
      .select()
      .from(products)
      .orderBy(
        desc(products.active),
        desc(products.featured),
        asc(products.name),
      ),
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100),
  ]);

  const fieldsByProduct = await listProductFields(productRows.map((p) => p.id));
  const productsWithFields = productRows.map((product) => ({
    ...product,
    fields: fieldsByProduct.get(product.id) ?? [],
  }));

  if (orderRows.length === 0) {
    return { products: productsWithFields, orders: [] };
  }

  const orderIds = orderRows.map((o) => o.id);
  const itemRows = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      productSlug: orderItems.productSlug,
      productName: orderItems.productName,
      serviceType: orderItems.serviceType,
      platform: orderItems.platform,
      rentalDuration: orderItems.rentalDuration,
      answers: orderItems.answers,
      quantity: orderItems.quantity,
      unitPriceMinor: orderItems.unitPriceMinor,
      lineTotalMinor: orderItems.lineTotalMinor,
    })
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds))
    .orderBy(asc(orderItems.productName));

  const itemsByOrder = new Map<string, typeof itemRows>();
  for (const item of itemRows) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  const hydratedOrders: AdminOrderRecord[] = orderRows.map((row) => {
    const lines = itemsByOrder.get(row.id) ?? [];
    return {
      id: row.id,
      orderNumber: row.orderNumber,
      userId: row.userId,
      status: row.status,
      fulfillmentStatus: row.fulfillmentStatus,
      fulfillmentNote: row.fulfillmentNote,
      rentalExpiresAt: row.rentalExpiresAt,
      fulfilledAt: row.fulfilledAt,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      customerPhone: row.customerPhone,
      customerNotes: row.customerNotes,
      currency: toSavedCurrency(row.currency),
      subtotalBaseMinor: row.subtotalBaseMinor,
      totalMinor: row.totalMinor,
      createdAt: row.createdAt,
      hasTopup: lines.some((l) => l.serviceType === "topup"),
      hasRental: lines.some((l) => l.serviceType === "rental"),
      items: lines,
    };
  });

  return {
    products: productsWithFields,
    orders: hydratedOrders,
  };
}
