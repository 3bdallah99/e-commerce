import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    description: text().notNull().default(""),
    /** Digital product kind: topup | game | rental | subscription */
    serviceType: text("service_type").notNull().default("game"),
    gameTitle: text("game_title").notNull().default(""),
    platform: text().notNull().default("PC / PS5 / Xbox"),
    deliveryLabel: text("delivery_label").notNull().default("تسليم فوري"),
    /** Duration label for account rentals or subscriptions, null for permanent items. */
    rentalDuration: text("rental_duration"),
    imageUrl: text("image_url"),
    bannerUrl: text("banner_url"),
    featured: boolean().notNull().default(false),
    /** Price in halalas (SAR x 100), the base currency. Never a float. */
    priceMinor: integer("price_minor").notNull(),
    stock: integer().notNull().default(0),
    active: boolean().notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("products_price_not_negative", sql`${t.priceMinor} >= 0`),
    check("products_stock_not_negative", sql`${t.stock} >= 0`),
  ],
);

/** The kinds of field an admin can add to a product. */
export const PRODUCT_FIELD_TYPES = [
  "short_text",
  "long_text",
  "number",
  "select",
] as const;

/** What the customer must tell us when ordering a product, set by the admin. */
export const productFields = pgTable(
  "product_fields",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    label: text().notNull(),
    type: text({ enum: PRODUCT_FIELD_TYPES }).notNull(),
    required: boolean().notNull().default(false),
    /** The choices of a `select` field; empty for every other type. */
    options: text().array().notNull().default(sql`'{}'::text[]`),
    /** Order on the page, lowest first. */
    position: integer().notNull().default(0),
  },
  (t) => [
    index("product_fields_product_id_index").on(t.productId),
    check(
      "product_fields_type_known",
      sql`${t.type} in ('short_text', 'long_text', 'number', 'select')`,
    ),
    check("product_fields_label_not_blank", sql`trim(${t.label}) <> ''`),
    check(
      "product_fields_options_only_for_select",
      sql`(${t.type} = 'select') = (cardinality(${t.options}) > 0)`,
    ),
  ],
);
