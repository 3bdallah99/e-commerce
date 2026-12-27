import { describe, expect, it } from "vitest";
import { normalizeForSearch, toLatinDigits } from "./arabic";

describe("toLatinDigits", () => {
  it.each([
    ["٦٦٠", "660"],
    ["۱۲", "12"],
    ["\u200f12\u200e", "12"],
  ])("turns %j into %j", (input, expected) => {
    expect(toLatinDigits(input)).toBe(expected);
  });
});

describe("normalizeForSearch", () => {
  it.each([
    ["إيجار", "ايجار"],
    ["جوهرة", "جوهره"],
    ["شَدّة", "شده"],
    ["PUBG", "pubg"],
  ])("treats %j and %j as equal", (a, b) => {
    expect(normalizeForSearch(a)).toBe(normalizeForSearch(b));
  });
});
