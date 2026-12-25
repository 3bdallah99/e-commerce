import { BASE_CURRENCY, CURRENCIES, type Currency } from "@/lib/money";

export type Rates = Partial<Record<Currency, number>>;
export type StoredRates = { rates: Rates; fetchedAt: Date };

const HOUR = 60 * 60 * 1000;
/** The source publishes once a day. */
const REFRESH_AFTER = 12 * HOUR;
/** Older rates could lose money, so stop using them. */
const UNUSABLE_AFTER = 72 * HOUR;

const RATES_URL = `https://open.er-api.com/v6/latest/${BASE_CURRENCY}`;

/** Checks a response from the rates service and keeps the currencies we sell in. */
export function parseRates(body: unknown): Rates {
  const data = body as {
    result?: unknown;
    base_code?: unknown;
    rates?: Record<string, unknown>;
  } | null;
  if (data?.result !== "success" || data.base_code !== BASE_CURRENCY) {
    throw new Error("Unexpected response from the exchange rate service");
  }
  const rates: Rates = {};
  for (const currency of CURRENCIES) {
    if (currency === BASE_CURRENCY) continue;
    const rate = data.rates?.[currency];
    if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
      throw new Error(`No valid exchange rate for ${currency}`);
    }
    rates[currency] = rate;
  }
  return rates;
}

export async function fetchRates(): Promise<Rates> {
  const response = await fetch(RATES_URL, {
    cache: "no-store",
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) {
    throw new Error(`Exchange rate service returned ${response.status}`);
  }
  return parseRates(await response.json());
}

/**
 * Picks the rates to use: stored ones while recent, otherwise new ones. If the
 * service is down, keeps the stored rates for a while, then returns null.
 */
export async function resolveRates(
  stored: StoredRates | null,
  now: Date,
  refresh: () => Promise<Rates>,
): Promise<Rates | null> {
  const age = stored
    ? now.getTime() - stored.fetchedAt.getTime()
    : Number.POSITIVE_INFINITY;
  if (stored && age < REFRESH_AFTER) return stored.rates;
  try {
    return await refresh();
  } catch (error) {
    console.error("Could not refresh exchange rates", error);
    return stored && age < UNUSABLE_AFTER ? stored.rates : null;
  }
}
