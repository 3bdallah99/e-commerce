import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./accounts";
import { products } from "./catalog";

export type OrderAnswer = { fieldId: string; label: string; value: string };

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderNumber: text("order_number").notNull().unique(),
    /** Linked authenticated customer account (null for guest orders). */
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** Order payment lifecycle: pending_payment | paid | cancelled */
    status: text().notNull().default("pending_payment"),
    /** Digital delivery lifecycle: pending | processing | fulfilled | issue */
    fulfillmentStatus: text("fulfillment_status").notNull().default("pending"),
    /** Delivered code, rental credentials, or top-up confirmation shown to owner. */
    fulfillmentNote: text("fulfillment_note").notNull().default(""),
    /** End timestamp for active timed account rentals, if applicable. */
    rentalExpiresAt: timestamp("rental_expires_at", { withTimezone: true }),
    fulfilledAt: timestamp("fulfilled_at", { withTimezone: true }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull().default(""),
    customerNotes: text("customer_notes").notNull().default(""),
    /** Saved visitor currency, exchange rate, and converted minor-unit totals. */
    currency: text().notNull(),
    exchangeRate: numeric("exchange_rate", {
      precision: 18,
      scale: 8,
      mode: "number",
    }).notNull(),
    subtotalBaseMinor: integer("subtotal_base_minor").notNull(),
    subtotalMinor: integer("subtotal_minor").notNull(),
    totalMinor: integer("total_minor").notNull(),
    /** SHA-256 digest of the order viewer capability token. */
    accessTokenHash: text("access_token_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("orders_user_id_idx").on(t.userId),
    check("orders_exchange_rate_positive", sql`${t.exchangeRate} > 0`),
    check(
      "orders_subtotal_base_not_negative",
      sql`${t.subtotalBaseMinor} >= 0`,
    ),
    check("orders_subtotal_not_negative", sql`${t.subtotalMinor} >= 0`),
    check("orders_total_not_negative", sql`${t.totalMinor} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),
    /** Snapshotted product metadata and prices at order creation time. */
    productSlug: text("product_slug").notNull(),
    productName: text("product_name").notNull(),
    serviceType: text("service_type").notNull(),
    platform: text().notNull(),
    deliveryLabel: text("delivery_label").notNull(),
    rentalDuration: text("rental_duration"),
    imageUrl: text("image_url"),
    /** What the customer filled in, with the labels as they were at the time. */
    answers: jsonb().$type<OrderAnswer[]>().notNull().default([]),
    quantity: integer().notNull(),
    unitBaseMinor: integer("unit_base_minor").notNull(),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    lineTotalMinor: integer("line_total_minor").notNull(),
  },
  (t) => [
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
    check("order_items_unit_base_not_negative", sql`${t.unitBaseMinor} >= 0`),
    check("order_items_unit_price_not_negative", sql`${t.unitPriceMinor} >= 0`),
    check("order_items_line_total_not_negative", sql`${t.lineTotalMinor} >= 0`),
  ],
);
