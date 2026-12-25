import { BASE_CURRENCY, type Currency } from "@/lib/money";

const EURO_COUNTRIES =
  "AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA XK";

const CURRENCY_BY_COUNTRY = new Map<string, Currency>([
  ["SA", "SAR"],
  ["EG", "EGP"],
  ["AE", "AED"],
  ["GB", "GBP"],
  ...EURO_COUNTRIES.split(" ").map((code): [string, Currency] => [code, "EUR"]),
]);

/** Set by the hosting network from the visitor's IP address. */
const COUNTRY_HEADERS = ["cf-ipcountry", "x-vercel-ip-country"];

/** Codes the networks use when they cannot tell the country. */
const UNKNOWN = new Set(["XX", "T1"]);

/** The visitor's two-letter country code, or null when it is not known. */
export function detectCountry(headers: Pick<Headers, "get">) {
  for (const name of COUNTRY_HEADERS) {
    const code = headers.get(name)?.trim().toUpperCase();
    if (code && /^[A-Z][A-Z0-9]$/.test(code) && !UNKNOWN.has(code)) return code;
  }
  return null;
}

/** Other countries see US dollars. An unknown country sees the base currency. */
export function currencyForCountry(country: string | null): Currency {
  if (!country) return BASE_CURRENCY;
  return CURRENCY_BY_COUNTRY.get(country) ?? "USD";
}
