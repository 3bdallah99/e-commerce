import { db, pool } from "@/db";
import { products } from "@/db/schema";

await db
  .insert(products)
  .values([
    { slug: "canvas-tote", name: "Canvas tote", priceMinor: 1800, stock: 25 },
    { slug: "ceramic-mug", name: "Ceramic mug", priceMinor: 1250, stock: 40 },
    { slug: "wool-scarf", name: "Wool scarf", priceMinor: 3499, stock: 0 },
  ])
  .onConflictDoNothing({ target: products.slug });

console.log("Sample products are in place");
await pool.end();
