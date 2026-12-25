import { describe, expect, it } from "vitest";
import { formatMoney } from "./money";

describe("formatMoney", () => {
  it("converts minor units to a price", () => {
    expect(formatMoney(1250, "USD")).toBe("$12.50");
  });

  it("respects currencies that do not have two decimals", () => {
    expect(formatMoney(1250, "JPY")).toBe("¥1,250");
    expect(formatMoney(1250, "KWD")).toContain("1.250");
  });

  it("rejects fractional amounts", () => {
    expect(() => formatMoney(12.5)).toThrow(RangeError);
  });
});
