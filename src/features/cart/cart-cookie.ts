export const CART_COOKIE_NAME = "pv_cart";
export const MAX_QTY_PER_ITEM = 10;
export const MAX_CART_LINES = 25;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CartEntry = {
  productId: string;
  quantity: number;
};

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

/**
 * Safely parses and normalizes the cart cookie.
 * Stores only product IDs and whole quantities — never prices or currency.
 */
export function parseCartCookie(raw: string | undefined): CartEntry[] {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const merged = new Map<string, number>();

  for (const entry of parsed) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as { productId?: unknown; quantity?: unknown };
    if (
      typeof record.productId !== "string" ||
      !isValidUuid(record.productId)
    ) {
      continue;
    }
    if (
      typeof record.quantity !== "number" ||
      !Number.isSafeInteger(record.quantity) ||
      record.quantity <= 0
    ) {
      continue;
    }

    const id = record.productId.trim().toLowerCase();
    const nextQty = Math.min(
      MAX_QTY_PER_ITEM,
      (merged.get(id) ?? 0) + record.quantity,
    );
    merged.set(id, nextQty);
    if (merged.size >= MAX_CART_LINES) break;
  }

  return Array.from(merged, ([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

export function serializeCartCookie(entries: readonly CartEntry[]): string {
  return JSON.stringify(entries.slice(0, MAX_CART_LINES));
}

export function upsertCartEntry(
  entries: readonly CartEntry[],
  productId: string,
  addQuantity: number,
  availableStock: number,
): CartEntry[] {
  const id = productId.trim().toLowerCase();
  if (!isValidUuid(id) || availableStock <= 0 || addQuantity <= 0) {
    return [...entries];
  }

  const cap = Math.min(MAX_QTY_PER_ITEM, availableStock);
  const existing = entries.find((item) => item.productId === id);

  if (existing) {
    return entries.map((item) =>
      item.productId === id
        ? { ...item, quantity: Math.min(cap, item.quantity + addQuantity) }
        : item,
    );
  }

  if (entries.length >= MAX_CART_LINES) return [...entries];
  return [...entries, { productId: id, quantity: Math.min(cap, addQuantity) }];
}

export function setCartEntryQuantity(
  entries: readonly CartEntry[],
  productId: string,
  nextQuantity: number,
  availableStock: number,
): CartEntry[] {
  const id = productId.trim().toLowerCase();
  if (!isValidUuid(id)) return [...entries];

  if (nextQuantity <= 0 || availableStock <= 0) {
    return entries.filter((item) => item.productId !== id);
  }

  const cap = Math.min(MAX_QTY_PER_ITEM, availableStock);
  return entries.map((item) =>
    item.productId === id
      ? { ...item, quantity: Math.min(cap, nextQuantity) }
      : item,
  );
}

export function removeCartEntry(
  entries: readonly CartEntry[],
  productId: string,
): CartEntry[] {
  const id = productId.trim().toLowerCase();
  return entries.filter((item) => item.productId !== id);
}

export function countCartUnits(entries: readonly CartEntry[]): number {
  return entries.reduce((sum, item) => sum + item.quantity, 0);
}
