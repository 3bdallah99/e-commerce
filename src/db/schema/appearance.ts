import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * How the store looks and what it says about itself. Each part the admin can
 * change is one row, such as `ticker`. A part without a row looks the way
 * `DEFAULT_SETTINGS` in features/appearance/settings.ts says.
 */
export const storeSettings = pgTable("store_settings", {
  key: text().primaryKey(),
  value: jsonb().$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** Pages the admin writes, such as the refund policy, at `/pages/<slug>`. */
export const storePages = pgTable(
  "store_pages",
  {
    /** Used in links and never changed, so shared links keep working. */
    slug: text().primaryKey(),
    title: text().notNull(),
    /** May hold simple formatting, see features/catalog/rich-text.ts. */
    body: text().notNull().default(""),
    published: boolean().notNull().default(false),
    /** Order in the footer, lowest first. */
    position: integer().notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("store_pages_title_not_blank", sql`trim(${t.title}) <> ''`),
    check(
      "store_pages_published_not_empty",
      sql`not ${t.published} or trim(${t.body}) <> ''`,
    ),
  ],
);
