import { connection } from "next/server";
import { getVisitorPricing } from "@/features/pricing/visitor-pricing";
import { BASE_CURRENCY, convertFromBase, formatMoney } from "@/lib/money";
import { listActiveProducts } from "./queries";

export async function ProductList() {
  // Stock and prices must be current, so render this per request.
  await connection();
  const [products, { currency, rate }] = await Promise.all([
    listActiveProducts(),
    getVisitorPricing(),
  ]);

  if (products.length === 0) return <p>لا توجد منتجات بعد.</p>;

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-3">
        {products.map((product) => (
          <li key={product.id} className="rounded-lg border p-4">
            <h2 className="font-medium">{product.name}</h2>
            <p>
              {formatMoney(convertFromBase(product.priceMinor, rate), currency)}
            </p>
            {product.stock === 0 && <p className="text-sm">نفدت الكمية</p>}
          </li>
        ))}
      </ul>
      {currency !== BASE_CURRENCY && (
        // The free rates service requires this link wherever its rates are used.
        <p className="mt-6 text-xs">
          <a href="https://www.exchangerate-api.com" lang="en" dir="ltr">
            Rates By Exchange Rate API
          </a>
        </p>
      )}
    </>
  );
}
