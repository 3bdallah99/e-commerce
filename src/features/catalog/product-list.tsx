import { connection } from "next/server";
import { formatMoney } from "@/lib/money";
import { listActiveProducts } from "./queries";

export async function ProductList() {
  // Stock and prices must be current, so render this per request.
  await connection();
  const products = await listActiveProducts();

  if (products.length === 0) return <p>No products yet.</p>;

  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {products.map((product) => (
        <li key={product.id} className="rounded-lg border p-4">
          <h2 className="font-medium">{product.name}</h2>
          <p>{formatMoney(product.priceMinor)}</p>
          {product.stock === 0 && <p className="text-sm">Out of stock</p>}
        </li>
      ))}
    </ul>
  );
}
