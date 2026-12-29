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
import {
  type CategoryColor,
  categories,
  products,
  SALE_KINDS,
} from "./catalog";

export type OrderAnswer = { fieldId: string; label: string; value: string };

/** The ways to pay so far. Only `transfer` is confirmed by an admin. */
export const PAYMENT_METHODS = ["transfer"] as const;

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
    /** What the customer filled in for the whole order, labels included. */
    answers: jsonb().$type<OrderAnswer[]>().notNull().default([]),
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
    /** How the money arrived. Null until it is confirmed. */
    paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }),
    /** The number of the transfer or its sender, as the admin typed it. */
    paymentReference: text("payment_reference").notNull().default(""),
    /** The same without spaces, marks and spelling differences, to find it. */
    paymentReferenceKey: text("payment_reference_key").notNull().default(""),
    /** Email of the admin who confirmed it, kept if the account is deleted. */
    paymentConfirmedBy: text("payment_confirmed_by"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** SHA-256 digest of the order viewer capability token. */
    accessTokenHash: text("access_token_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("orders_user_id_idx").on(t.userId),
    index("orders_payment_reference_key_idx").on(t.paymentReferenceKey),
    check("orders_exchange_rate_positive", sql`${t.exchangeRate} > 0`),
    check(
      "orders_subtotal_base_not_negative",
      sql`${t.subtotalBaseMinor} >= 0`,
    ),
    check("orders_subtotal_not_negative", sql`${t.subtotalMinor} >= 0`),
    check("orders_total_not_negative", sql`${t.totalMinor} >= 0`),
    // A transfer is confirmed by hand, so the order must say who did it.
    check(
      "orders_transfer_confirmed",
      sql`${t.paymentMethod} is distinct from 'transfer' or (${t.status} = 'paid' and trim(${t.paymentReference}) <> '' and ${t.paymentConfirmedBy} is not null and ${t.paidAt} is not null)`,
    ),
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
    /** The category as it was, so changing or deleting it alters no order. */
    categoryBadge: text("category_badge").notNull().default(""),
    categoryColor: text("category_color")
      .$type<CategoryColor>()
      .notNull()
      .default("bone"),
    saleKind: text("sale_kind", { enum: SALE_KINDS })
      .notNull()
      .default("permanent"),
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

/** What a ready message can turn the delivery status of an order into. */
export const MESSAGE_STATUSES = ["fulfilled", "processing", "issue"] as const;

/**
 * Texts the admin puts in orders instead of typing them each time. The parts
 * in braces are filled in, see features/orders/delivery-message.ts. An order
 * keeps its own copy, so changing a message changes no order.
 */
export const deliveryMessages = pgTable(
  "delivery_messages",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    body: text().notNull(),
    /** The only category it is offered for; null for all of them. */
    categorySlug: text("category_slug").references(() => categories.slug, {
      onDelete: "set null",
    }),
    fulfillmentStatus: text("fulfillment_status", {
      enum: MESSAGE_STATUSES,
    }).notNull(),
    /** Order in the lists, lowest first. */
    position: integer().notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("delivery_messages_name_not_blank", sql`trim(${t.name}) <> ''`),
    check("delivery_messages_body_not_blank", sql`trim(${t.body}) <> ''`),
    check(
      "delivery_messages_status_known",
      sql`${t.fulfillmentStatus} in ('fulfilled', 'processing', 'issue')`,
    ),
  ],
);
