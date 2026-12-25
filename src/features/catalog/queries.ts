import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";

export function listActiveProducts() {
  return db
    .select({
      id: products.id,
      name: products.name,
      priceMinor: products.priceMinor,
      stock: products.stock,
    })
    .from(products)
    .where(eq(products.active, true))
    .orderBy(asc(products.name));
}
