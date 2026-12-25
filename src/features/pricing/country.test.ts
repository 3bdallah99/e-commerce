import { describe, expect, it } from "vitest";
import { currencyForCountry, detectCountry } from "./country";

describe("currencyForCountry", () => {
  it.each([
    ["SA", "SAR"],
    ["EG", "EGP"],
    ["AE", "AED"],
    ["GB", "GBP"],
    ["DE", "EUR"],
    ["US", "USD"],
    ["KW", "USD"],
    [null, "SAR"],
  ])("%s pays in %s", (country, currency) => {
    expect(currencyForCountry(country)).toBe(currency);
  });
});

describe("detectCountry", () => {
  it("reads the header set by either host", () => {
    expect(detectCountry(new Headers({ "cf-ipcountry": "EG" }))).toBe("EG");
    expect(detectCountry(new Headers({ "x-vercel-ip-country": "sa" }))).toBe(
      "SA",
    );
  });

  it.each(["XX", "T1", "", "Egypt"])("treats %j as unknown", (value) => {
    expect(detectCountry(new Headers({ "cf-ipcountry": value }))).toBeNull();
  });
});
