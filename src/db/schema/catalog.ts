import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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
