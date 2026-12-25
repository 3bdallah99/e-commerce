import { describe, expect, it } from "vitest";
import { convertFromBase, formatMoney } from "./money";

describe("formatMoney", () => {
  it("shows an Arabic price with 0-9 digits", () => {
    expect(formatMoney(125_865, "SAR")).toContain("1,258.65");
    expect(formatMoney(125_865, "SAR")).toContain("ر.س");
    expect(formatMoney(125_865, "EGP")).toContain("ج.م");
  });

  it("rejects fractional amounts", () => {
    expect(() => formatMoney(12.5, "USD")).toThrow(RangeError);
  });
});

describe("convertFromBase", () => {
  it("rounds to a whole minor unit", () => {
    expect(convertFromBase(1250, 14.369212)).toBe(17962);
    expect(convertFromBase(1250, 0.266667)).toBe(333);
  });

  it("leaves base-currency prices unchanged", () => {
    expect(convertFromBase(3499, 1)).toBe(3499);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects a rate of %s",
    (rate) => {
      expect(() => convertFromBase(1250, rate)).toThrow(RangeError);
    },
  );
});
