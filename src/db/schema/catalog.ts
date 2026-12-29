import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/** A fact customers read on the product page, such as "المنطقة: السعودية". */
export type ProductSpec = { label: string; value: string };

/** One step of "how you receive your order" on the product page. */
export type DeliveryStep = { title: string; detail: string };

/** The kinds of field an admin can add to a product. */
export const PRODUCT_FIELD_TYPES = [
  "short_text",
  "long_text",
  "number",
  "select",
  "date",
  "checkbox",
] as const;

/** A field that new products in a category start with. */
export type DefaultProductField = {
  label: string;
  helpText: string;
  type: (typeof PRODUCT_FIELD_TYPES)[number];
  required: boolean;
  options: string[];
};

/**
 * What the customer gets: something to keep, something that lasts for a while,
 * or an account we lend and take back, which has an end time on the order.
 */
export const SALE_KINDS = ["permanent", "subscription", "rental"] as const;
export type SaleKind = (typeof SALE_KINDS)[number];

export type CategoryColor = "brand" | "bone" | "tag" | "lilac" | "ok" | "hot";
export type CategoryIcon =
  | "bolt"
  | "gamepad"
  | "clock"
  | "shield"
  | "gift"
  | "card"
  | "key"
  | "star"
  | "crown"
  | "screen";

/** The sections of the store, made and ordered by the admin. */
export const categories = pgTable(
  "categories",
  {
    /** Used in links and never changed, so shared links keep working. */
    slug: text().primaryKey(),
    name: text().notNull(),
    /** The short text stamped on the pictures of its products. */
    badge: text().notNull(),
    /** One line about it on the home page; may be empty. */
    summary: text().notNull().default(""),
    /** The text of the buy button. */
    ctaLabel: text("cta_label").notNull(),
    icon: text().$type<CategoryIcon>().notNull(),
    color: text().$type<CategoryColor>().notNull(),
    saleKind: text("sale_kind", { enum: SALE_KINDS }).notNull(),
    /** Copied into new products only. Changing them changes no product. */
    defaultFields: jsonb("default_fields")
      .$type<DefaultProductField[]>()
      .notNull()
      .default([]),
    /** Shown for its products that have no steps of their own. */
    deliverySteps: jsonb("delivery_steps")
      .$type<DeliveryStep[]>()
      .notNull()
      .default([]),
    /** Order in the store, lowest first. */
    position: integer().notNull().default(0),
    /** Hides the category and takes everything in it off sale. */
    hidden: boolean().notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("categories_name_not_blank", sql`trim(${t.name}) <> ''`),
    check(
      "categories_sale_kind_known",
      sql`${t.saleKind} in ('permanent', 'subscription', 'rental')`,
    ),
  ],
);

export const products = pgTable(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    /** May hold simple formatting, see features/catalog/rich-text.ts. */
    description: text().notNull().default(""),
    /** The category this product is in. */
    serviceType: text("service_type")
      .notNull()
      .references(() => categories.slug),
    gameTitle: text("game_title").notNull().default(""),
    platform: text().notNull().default("PC / PS5 / Xbox"),
    deliveryLabel: text("delivery_label").notNull().default("تسليم فوري"),
    /** Duration label for account rentals or subscriptions, null for permanent items. */
    rentalDuration: text("rental_duration"),
    /** The main image, shown on cards, in the cart and on orders. */
    imageUrl: text("image_url"),
    /** More images for the product page, in order. */
    extraImages: text("extra_images")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    bannerUrl: text("banner_url"),
    specs: jsonb().$type<ProductSpec[]>().notNull().default([]),
    /** Empty when the product has no warranty to show. */
    warranty: text().notNull().default("ضمان تفعيل كامل"),
    /** Empty to show the steps of the product's category. */
    deliverySteps: jsonb("delivery_steps")
      .$type<DeliveryStep[]>()
      .notNull()
      .default([]),
    featured: boolean().notNull().default(false),
    /** Order among the featured products, lowest first. */
    featuredPosition: integer("featured_position").notNull().default(0),
    /** Price in halalas (SAR x 100), the base currency. Never a float. */
    priceMinor: integer("price_minor").notNull(),
    stock: integer().notNull().default(0),
    active: boolean().notNull().default(true),
    /** Set when the admin puts a product away. Old orders still point to it. */
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("products_price_not_negative", sql`${t.priceMinor} >= 0`),
    check("products_stock_not_negative", sql`${t.stock} >= 0`),
    check(
      "products_archived_not_active",
      sql`${t.archivedAt} is null or not ${t.active}`,
    ),
  ],
);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/**
 * Images an admin uploaded, served from `/media/<id>`. A row never changes and
 * is not deleted with its product, because old orders show the same image.
 */
export const uploadedImages = pgTable("uploaded_images", {
  id: uuid().primaryKey().defaultRandom(),
  contentType: text("content_type").notNull(),
  bytes: bytea().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/** What the customer must tell us when ordering a product, set by the admin. */
export const productFields = pgTable(
  "product_fields",
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    label: text().notNull(),
    /** A hint under the field, such as where to find a player ID. */
    helpText: text("help_text").notNull().default(""),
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
      sql`${t.type} in ('short_text', 'long_text', 'number', 'select', 'date', 'checkbox')`,
    ),
    check("product_fields_label_not_blank", sql`trim(${t.label}) <> ''`),
    check(
      "product_fields_options_only_for_select",
      sql`(${t.type} = 'select') = (cardinality(${t.options}) > 0)`,
    ),
  ],
);
