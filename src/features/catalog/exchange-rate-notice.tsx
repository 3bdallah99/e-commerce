import { BASE_CURRENCY, type Currency } from "@/lib/money";

export function ExchangeRateNotice({ currency }: { currency: Currency }) {
  if (currency === BASE_CURRENCY) return null;

  return (
    <p className="mt-10 text-xs text-bone/50">
      تُعرض الأسعار بعملتك المحلية وفق سعر الصرف اليومي —{" "}
      <a
        href="https://www.exchangerate-api.com"
        lang="en"
        dir="ltr"
        className="text-lilac underline decoration-2 underline-offset-4 hover:text-tag"
      >
        Rates By Exchange Rate API
      </a>
    </p>
  );
}
