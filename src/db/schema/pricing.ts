import { sql } from "drizzle-orm";
import { check, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Latest rate for each currency: how much of it one SAR buys. */
export const exchangeRates = pgTable(
  "exchange_rates",
  {
    currency: text().primaryKey(),
    rate: numeric({ precision: 18, scale: 8, mode: "number" }).notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  },
  (t) => [check("exchange_rates_rate_positive", sql`${t.rate} > 0`)],
);
