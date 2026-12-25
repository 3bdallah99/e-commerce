/** Product prices are entered and stored in this currency. */
export const BASE_CURRENCY = "SAR";

/** The currencies XPay (Egypt) can charge. All of them have two decimals. */
export const CURRENCIES = ["SAR", "EGP", "USD", "EUR", "AED", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];

function assertMinorUnits(amountMinor: number) {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(
      `Money must be a whole number of minor units, got ${amountMinor}`,
    );
  }
}

/** Arabic text with 0-9 digits, set explicitly so server and browser agree. */
const LOCALE = "ar-u-nu-latn";

/** Formats an integer amount in the smallest unit, e.g. 1250 SAR -> 12.50 ر.س. */
export function formatMoney(amountMinor: number, currency: Currency) {
  assertMinorUnits(amountMinor);
  return new Intl.NumberFormat(LOCALE, { style: "currency", currency }).format(
    amountMinor / 100,
  );
}

/** Converts a base-currency price, rounded to the nearest minor unit. */
export function convertFromBase(baseMinor: number, rate: number) {
  assertMinorUnits(baseMinor);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new RangeError(`Exchange rate must be positive, got ${rate}`);
  }
  return Math.round(baseMinor * rate);
}
