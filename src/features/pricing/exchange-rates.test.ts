import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseRates, resolveRates } from "./exchange-rates";

const good = {
  result: "success",
  base_code: "SAR",
  rates: {
    SAR: 1,
    EGP: 14.4,
    USD: 0.27,
    EUR: 0.25,
    AED: 0.98,
    GBP: 0.21,
    JPY: 41,
  },
};

describe("parseRates", () => {
  it("keeps only the currencies we sell in", () => {
    expect(parseRates(good)).toEqual({
      EGP: 14.4,
      USD: 0.27,
      EUR: 0.25,
      AED: 0.98,
      GBP: 0.21,
    });
  });

  it.each([
    ["an error result", { ...good, result: "error" }],
    ["another base currency", { ...good, base_code: "USD" }],
    ["a missing rate", { ...good, rates: { EGP: 14.4 } }],
    ["a zero rate", { ...good, rates: { ...good.rates, EGP: 0 } }],
    ["nothing", null],
  ])("rejects %s", (_name, body) => {
    expect(() => parseRates(body)).toThrow();
  });
});

describe("resolveRates", () => {
  const now = new Date("2026-12-25T12:00:00Z");
  const storedHoursAgo = (hours: number) => ({
    rates: { EGP: 14 },
    fetchedAt: new Date(now.getTime() - hours * 3_600_000),
  });
  const refreshed = vi.fn(async () => ({ EGP: 15 }));
  const down = async () => {
    throw new Error("service down");
  };

  beforeEach(() => {
    refreshed.mockClear();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("uses recent rates without calling the service", async () => {
    expect(await resolveRates(storedHoursAgo(1), now, refreshed)).toEqual({
      EGP: 14,
    });
    expect(refreshed).not.toHaveBeenCalled();
  });

  it("refreshes when rates are old or missing", async () => {
    expect(await resolveRates(storedHoursAgo(13), now, refreshed)).toEqual({
      EGP: 15,
    });
    expect(await resolveRates(null, now, refreshed)).toEqual({ EGP: 15 });
  });

  it("keeps yesterday's rates while the service is down", async () => {
    expect(await resolveRates(storedHoursAgo(24), now, down)).toEqual({
      EGP: 14,
    });
  });

  it("gives up on rates that are too old", async () => {
    expect(await resolveRates(storedHoursAgo(73), now, down)).toBeNull();
    expect(await resolveRates(null, now, down)).toBeNull();
  });
});
