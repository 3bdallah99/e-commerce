import { asc, eq, getTableColumns } from "drizzle-orm";
import { db } from "@/db";
import { categories, deliveryMessages } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { requireAdminSession } from "../auth";

/** Every ready message in the admin's order, with its category's name. */
export async function listDeliveryMessages() {
  await requireAdminSession();
  return db
    .select({
      ...getTableColumns(deliveryMessages),
      categoryName: categories.name,
    })
    .from(deliveryMessages)
    .leftJoin(categories, eq(deliveryMessages.categorySlug, categories.slug))
    .orderBy(asc(deliveryMessages.position), asc(deliveryMessages.createdAt));
}

export type AdminMessage = Awaited<
  ReturnType<typeof listDeliveryMessages>
>[number];

export async function getDeliveryMessage(
  id: string,
): Promise<AdminMessage | null> {
  if (!isValidUuid(id)) return null;
  const messages = await listDeliveryMessages();
  return messages.find((message) => message.id === id) ?? null;
}
