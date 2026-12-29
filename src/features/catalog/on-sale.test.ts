import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/db", async () => {
  const { drizzle } = await import("drizzle-orm/node-postgres");
  return { db: drizzle.mock() };
});

import { isOnSale } from "./queries";

describe("isOnSale", () => {
  it("needs a published product in a category that is not hidden", () => {
    const { sql, params } = new PgDialect().sqlToQuery(isOnSale);
    expect(sql).toBe(
      '("products"."active" and "products"."service_type" in (select "slug" from "categories" where "categories"."hidden" = $1))',
    );
    expect(params).toEqual([false]);
  });
});
