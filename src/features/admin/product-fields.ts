import { and, eq, notInArray } from "drizzle-orm";
import type { db } from "@/db";
import { productFields } from "@/db/schema";
import type { ValidatedProductField } from "./validation";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Makes a product's fields match the submitted list, in its order. Fields that
 * stay keep their id, so a checkout page that is already open still works.
 */
export async function saveProductFields(
  tx: Transaction,
  productId: string,
  fields: readonly ValidatedProductField[],
) {
  const keptIds: string[] = [];

  for (const [position, { id, ...values }] of fields.entries()) {
    if (id) {
      // The product is matched too: the id came from the browser.
      const [updated] = await tx
        .update(productFields)
        .set({ ...values, position })
        .where(
          and(eq(productFields.id, id), eq(productFields.productId, productId)),
        )
        .returning({ id: productFields.id });
      if (updated) {
        keptIds.push(updated.id);
        continue;
      }
    }
    const [created] = await tx
      .insert(productFields)
      .values({ ...values, position, productId })
      .returning({ id: productFields.id });
    keptIds.push(created.id);
  }

  await tx
    .delete(productFields)
    .where(
      and(
        eq(productFields.productId, productId),
        keptIds.length > 0 ? notInArray(productFields.id, keptIds) : undefined,
      ),
    );
}
