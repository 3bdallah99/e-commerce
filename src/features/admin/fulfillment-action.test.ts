import { beforeEach, expect, it, vi } from "vitest";

const { queries, answers } = vi.hoisted(() => ({
  queries: [] as { text: string; params: unknown[] }[],
  /** Rows for the next queries, in order. */
  answers: [] as unknown[][][],
}));

vi.mock("@/db", async () => {
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const client = {
    query: async ({ text }: { text: string }, params: unknown[]) => {
      queries.push({ text, params });
      return { rows: answers.shift() ?? [] };
    },
  };
  return { db: drizzle({ client: client as never }) };
});
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("./auth", () => ({
  AdminForbiddenError: class extends Error {},
  requireAdminSession: async () => ({ user: {} }),
}));

import { updateOrderFulfillmentAdminAction } from "./actions";

const ORDER = "3f2b8c1e-6a0d-4b57-9c3e-2f1a7d8e9b10";

function save(values: Record<string, string>) {
  const data = new FormData();
  const all = { orderId: ORDER, fulfillmentStatus: "fulfilled", ...values };
  for (const [name, value] of Object.entries(all)) data.set(name, value);
  return updateOrderFulfillmentAdminAction({}, data);
}

const updates = () => queries.filter(({ text }) => text.startsWith("update"));

beforeEach(() => {
  queries.length = 0;
  answers.length = 0;
});

it("does not deliver a rental without saying when it ends", async () => {
  answers.push([["paid", true]]);
  expect((await save({})).ok).toBe(false);
  expect(updates()).toEqual([]);

  answers.push([["paid", true]], [[ORDER]]);
  expect((await save({ rentalPresetDays: "7" })).ok).toBe(true);
  expect(updates()).toHaveLength(1);
});

it("asks for no end date for other products, or before delivery", async () => {
  answers.push([["paid", false]], [[ORDER]]);
  expect((await save({})).ok).toBe(true);
  answers.push([["paid", true]], [[ORDER]]);
  expect((await save({ fulfillmentStatus: "processing" })).ok).toBe(true);
});

it("delivers nothing before payment", async () => {
  answers.push([["pending_payment", false]]);
  expect((await save({})).ok).toBe(false);
  expect(updates()).toEqual([]);
});
