import { describe, expect, it } from "vitest";
import {
  getOrderState,
  parseOrderFilter,
  statusAfterMessages,
} from "./order-state";

describe("getOrderState", () => {
  it.each([
    ["paid", "pending", "ready"],
    ["paid", "processing", "processing"],
    ["paid", "issue", "issue"],
    ["paid", "fulfilled", "done"],
    ["pending_payment", "pending", "unpaid"],
    ["pending_payment", "issue", "issue"],
    ["cancelled", "pending", "cancelled"],
    ["cancelled", "issue", "cancelled"],
  ])("%s and %s is %s", (status, fulfillment, state) => {
    expect(getOrderState(status, fulfillment)).toBe(state);
  });

  it("never shows an order as ready or done unless it is paid", () => {
    for (const status of ["pending_payment", "unknown", ""]) {
      expect(getOrderState(status, "fulfilled")).toBe("unpaid");
      expect(getOrderState(status, "pending")).toBe("unpaid");
    }
  });
});

describe("parseOrderFilter", () => {
  it("falls back to the orders that need work", () => {
    expect(parseOrderFilter("done")).toBe("done");
    for (const raw of [undefined, "", "toString", ["done"]]) {
      expect(parseOrderFilter(raw)).toBe("todo");
    }
  });
});

describe("statusAfterMessages", () => {
  const both = ["a", "b"];

  it("follows the message of a single product", () => {
    expect(statusAfterMessages(["a"], { a: "fulfilled" }, "pending")).toBe(
      "fulfilled",
    );
    expect(statusAfterMessages(["a"], { a: "fulfilled" }, "issue")).toBe(
      "fulfilled",
    );
  });

  it("follows the least finished product, whichever was picked last", () => {
    for (const picked of [
      { a: "issue", b: "fulfilled" },
      { b: "fulfilled", a: "issue" },
    ] as const) {
      expect(statusAfterMessages(both, picked, "pending")).toBe("issue");
    }
    expect(
      statusAfterMessages(both, { a: "fulfilled", b: "fulfilled" }, "pending"),
    ).toBe("fulfilled");
  });

  it("does not deliver an order while a product has no message", () => {
    expect(statusAfterMessages(both, { b: "fulfilled" }, "pending")).toBe(
      "processing",
    );
    expect(statusAfterMessages(both, { b: "fulfilled" }, "issue")).toBe(
      "issue",
    );
  });
});
