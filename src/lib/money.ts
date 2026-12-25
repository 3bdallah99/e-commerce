/** The store sells in one currency. Placeholder until the team picks the market. */
export const CURRENCY = "USD";

/** Formats an integer amount in the currency's smallest unit, e.g. 1250 -> $12.50. */
export function formatMoney(
  amountMinor: number,
  currency = CURRENCY,
  locale = "en",
) {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(
      `Money must be a whole number of minor units, got ${amountMinor}`,
    );
  }
  const format = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format(amountMinor / 10 ** digits);
}
