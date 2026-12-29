import { beforeEach, describe, expect, it, vi } from "vitest";

const { queries, answers, session } = vi.hoisted(() => ({
  queries: [] as { text: string; params: unknown[] }[],
  /** Rows for the next queries, in order. */
  answers: [] as unknown[][][],
  session: { isAdmin: true },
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
vi.mock("./auth", () => {
  class AdminForbiddenError extends Error {}
  return {
    AdminForbiddenError,
    requireAdminSession: async () => {
      if (!session.isAdmin) throw new AdminForbiddenError();
      return { user: { email: "owner@example.com" } };
    },
  };
});

import {
  confirmTransferAdminAction,
  undoTransferAdminAction,
} from "./payment-actions";

const ORDER = "3f2b8c1e-6a0d-4b57-9c3e-2f1a7d8e9b10";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

const confirm = (values: Record<string, string> = {}) =>
  confirmTransferAdminAction(
    {},
    form({ orderId: ORDER, reference: "FT-1", received: "on", ...values }),
  );

const updates = () => queries.filter(({ text }) => text.startsWith("update"));

beforeEach(() => {
  queries.length = 0;
  answers.length = 0;
  session.isAdmin = true;
});

describe("confirmTransferAdminAction", () => {
  it("marks only an order that waits for payment, and says who did it", async () => {
    answers.push([], [[ORDER]]);
    expect((await confirm()).ok).toBe(true);

    const [update] = updates();
    expect(update.text).toContain(
      'where ("orders"."id" = $7 and "orders"."status" = $8)',
    );
    expect(update.params).toEqual([
      "paid",
      "transfer",
      "FT-1",
      "ft1",
      "owner@example.com",
      expect.any(String),
      ORDER,
      "pending_payment",
    ]);
  });

  it("reports an order that was paid or cancelled in the meantime", async () => {
    answers.push([], []);
    expect((await confirm()).ok).toBe(false);
  });

  it("changes nothing for somebody who is not an admin", async () => {
    session.isAdmin = false;
    expect((await confirm()).ok).toBe(false);
    await expect(
      undoTransferAdminAction(form({ orderId: ORDER })),
    ).rejects.toThrow();
    expect(queries).toEqual([]);
  });

  it("changes nothing without a reference or the admin's confirmation", async () => {
    expect((await confirm({ reference: "" })).ok).toBe(false);
    expect((await confirm({ received: "" })).ok).toBe(false);
    expect((await confirm({ orderId: "1" })).ok).toBe(false);
    expect(queries).toEqual([]);
  });

  it("stops at a transfer that another order already has", async () => {
    answers.push([["PV-20261229-A1B2C3"]]);
    expect(await confirm()).toMatchObject({
      ok: false,
      repeated: { reference: "FT-1", orderNumber: "PV-20261229-A1B2C3" },
    });
    expect(updates()).toEqual([]);
    // Looked up by its letters and digits, not the way it was typed.
    expect(queries[0].text).toContain('"orders"."payment_reference_key" = $1');
    expect(queries[0].params[0]).toBe("ft1");

    // Agreeing to one transfer says nothing about another.
    answers.push([["PV-20261229-A1B2C3"]]);
    expect(
      (await confirm({ reference: "FT-2", allowRepeated: "FT-1" })).ok,
    ).toBe(false);
    expect(updates()).toEqual([]);

    answers.push([[ORDER]]);
    expect((await confirm({ allowRepeated: "FT-1" })).ok).toBe(true);
    expect(updates()).toHaveLength(1);
  });
});

describe("undoTransferAdminAction", () => {
  it("only takes back a transfer before anything reached the customer", async () => {
    await undoTransferAdminAction(form({ orderId: ORDER }));
    const [update] = updates();
    expect(update.text).toContain(
      'where ("orders"."id" = $7 and "orders"."status" = $8 and "orders"."payment_method" = $9 and "orders"."fulfillment_status" in ($10, $11) and "orders"."fulfillment_note" = $12 and "orders"."rental_expires_at" is null)',
    );
    expect(update.params.slice(6)).toEqual([
      ORDER,
      "paid",
      "transfer",
      "pending",
      "issue",
      "",
    ]);
  });
});
