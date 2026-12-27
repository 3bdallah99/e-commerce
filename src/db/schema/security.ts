import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Counts recent attempts, so passwords and order numbers can't be guessed. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    /** SHA-256 of what is being limited, so no email or IP address is stored. */
    key: text().primaryKey(),
    attempts: integer().notNull(),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_limits_reset_at_idx").on(t.resetAt)],
);
