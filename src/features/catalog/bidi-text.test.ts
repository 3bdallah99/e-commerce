import { describe, expect, it } from "vitest";
import { splitDirections } from "./bidi-text";

/** The parts that are shown left to right. */
const ltr = (text: string) =>
  splitDirections(text).filter((_, index) => index % 2 === 1);

describe("splitDirections", () => {
  it("keeps the groups of a phone or account number in order", () => {
    expect(ltr("رقم الحساب: 1234 5678 9012 ثم أرسل الإيصال")).toEqual([
      "1234 5678 9012",
    ]);
    expect(ltr("اتصل على +966 51 234 5678.")).toEqual(["+966 51 234 5678"]);
    expect(ltr("الآيبان: SA03 8000 0000 6080")).toEqual([
      "SA03 8000 0000 6080",
    ]);
  });

  it("leaves short numbers to the Arabic text around them", () => {
    expect(ltr("خلال 10 دقائق، أو 30 60 90 يوماً")).toEqual([]);
    expect(ltr("10 V-Bucks")).toEqual(["V-Bucks"]);
  });

  it("keeps a time and an amount whole", () => {
    expect(ltr("ينتهي في 2026-12-29 10:30 مساءً")).toEqual(["2026-12-29"]);
    expect(ltr("يوم 2026-12-29 10 صباحاً")).toEqual(["2026-12-29"]);
    expect(ltr("الساعة 10:30 2026-12-29")).toEqual(["2026-12-29"]);
    expect(ltr("المبلغ 12345678.50 ريال")).toEqual([]);
    // Other text right before a number does not hide it.
    expect(ltr("رقم الحساب:1234 5678 9012.")).toEqual(["1234 5678 9012"]);
    expect(ltr("0512345678، 10:30")).toEqual(["0512345678"]);
  });

  it("leaves the end of the sentence out of a Latin name", () => {
    expect(ltr("تم شحن PUBG Mobile UC.")).toEqual(["PUBG Mobile UC"]);
    expect(ltr("أرسل هذا إلى EA:")).toEqual(["EA"]);
    expect(ltr("نسخة v1.5 جديدة")).toEqual(["v1.5"]);
  });

  it("loses no text", () => {
    const text = "شحن 1000 جوهرة Mobile Legends — 1234 5678 90";
    expect(splitDirections(text).join("")).toBe(text);
  });
});
