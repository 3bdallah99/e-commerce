import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { exchangeRates } from "@/db/schema";
import { BASE_CURRENCY, type Currency } from "@/lib/money";
import { currencyForCountry, detectCountry } from "./country";
import { fetchRates, type Rates, resolveRates } from "./exchange-rates";

/** After a failure, wait before trying the service again (it limits callers). */
const RETRY_AFTER = 20 * 60 * 1000;
let retryAt = 0;

async function loadStoredRates() {
  const rows = await db.select().from(exchangeRates);
  if (rows.length === 0) return null;
  return {
    rates: Object.fromEntries(
      rows.map((row) => [row.currency, row.rate]),
    ) as Rates,
    fetchedAt: new Date(Math.min(...rows.map((r) => r.fetchedAt.getTime()))),
  };
}

async function refreshRates() {
  if (Date.now() < retryAt) throw new Error("Waiting before the next attempt");
  try {
    const rates = await fetchRates();
    const fetchedAt = new Date();
    await db
      .insert(exchangeRates)
      .values(
        Object.entries(rates).map(([currency, rate]) => ({
          currency,
          rate,
          fetchedAt,
        })),
      )
      .onConflictDoUpdate({
        target: exchangeRates.currency,
        set: {
          rate: sql`excluded.rate`,
          fetchedAt: sql`excluded.fetched_at`,
        },
      });
    return rates;
  } catch (error) {
    retryAt = Date.now() + RETRY_AFTER;
    throw error;
  }
}

/** The visitor's two-letter country code, or null when it is not known. */
export async function getVisitorCountry(): Promise<string | null> {
  const devCountry =
    process.env.NODE_ENV === "development" ? process.env.DEV_COUNTRY : null;
  return detectCountry(await headers()) ?? (devCountry || null);
}

/**
 * The currency for this visitor and its rate from the base currency.
 * Falls back to the base currency when no safe rate is available.
 */
export async function getVisitorPricing(): Promise<{
  currency: Currency;
  rate: number;
}> {
  const currency = currencyForCountry(await getVisitorCountry());
  const base = { currency: BASE_CURRENCY, rate: 1 } as const;
  if (currency === BASE_CURRENCY) return base;

  const rates = await resolveRates(
    await loadStoredRates(),
    new Date(),
    refreshRates,
  );
  const rate = rates?.[currency];
  return rate ? { currency, rate } : base;
}
