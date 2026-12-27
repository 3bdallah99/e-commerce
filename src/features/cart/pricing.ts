import { type Currency, convertFromBase } from "@/lib/money";
import { type CartEntry, MAX_QTY_PER_ITEM } from "./cart-cookie";

export type CartProductRecord = {
  id: string;
  slug: string;
  name: string;
  serviceType: string;
  gameTitle: string;
  platform: string;
  deliveryLabel: string;
  rentalDuration: string | null;
  imageUrl: string | null;
  priceMinor: number;
  stock: number;
};

export type ComputedCartLine = {
  product: CartProductRecord;
  requestedQuantity: number;
  effectiveQuantity: number;
  stockAdjusted: boolean;
  outOfStock: boolean;
  unitBaseMinor: number;
  unitPriceMinor: number;
  lineBaseMinor: number;
  lineTotalMinor: number;
};

export type ComputedCart = {
  lines: ComputedCartLine[];
  currency: Currency;
  rate: number;
  totalUnits: number;
  subtotalBaseMinor: number;
  subtotalMinor: number;
  totalMinor: number;
  hasOutOfStockLines: boolean;
  requiresPlayerAccount: boolean;
  hasRentalLines: boolean;
};

/**
 * Calculates every unit price, line total, and cart total on the server
 * from fresh database product prices and the visitor's active exchange rate.
 */
export function calculateCartPricing(
  entries: readonly CartEntry[],
  productsById: ReadonlyMap<string, CartProductRecord>,
  pricing: { currency: Currency; rate: number },
): ComputedCart {
  const lines: ComputedCartLine[] = [];

  for (const entry of entries) {
    const product = productsById.get(entry.productId);
    if (!product) continue;

    const outOfStock = product.stock <= 0;
    const cap = Math.min(MAX_QTY_PER_ITEM, Math.max(0, product.stock));
    const effectiveQuantity = outOfStock ? 0 : Math.min(entry.quantity, cap);
    const unitBaseMinor = product.priceMinor;
    const unitPriceMinor = convertFromBase(unitBaseMinor, pricing.rate);
    const lineBaseMinor = unitBaseMinor * effectiveQuantity;
    const lineTotalMinor = unitPriceMinor * effectiveQuantity;

    lines.push({
      product,
      requestedQuantity: entry.quantity,
      effectiveQuantity,
      stockAdjusted: !outOfStock && effectiveQuantity < entry.quantity,
      outOfStock,
      unitBaseMinor,
      unitPriceMinor,
      lineBaseMinor,
      lineTotalMinor,
    });
  }

  const purchasableLines = lines.filter((line) => !line.outOfStock);
  const totalUnits = purchasableLines.reduce(
    (sum, line) => sum + line.effectiveQuantity,
    0,
  );
  const subtotalBaseMinor = purchasableLines.reduce(
    (sum, line) => sum + line.lineBaseMinor,
    0,
  );
  const subtotalMinor = purchasableLines.reduce(
    (sum, line) => sum + line.lineTotalMinor,
    0,
  );

  return {
    lines,
    currency: pricing.currency,
    rate: pricing.rate,
    totalUnits,
    subtotalBaseMinor,
    subtotalMinor,
    totalMinor: subtotalMinor,
    hasOutOfStockLines: lines.some((line) => line.outOfStock),
    requiresPlayerAccount: purchasableLines.some(
      (line) => line.product.serviceType === "topup",
    ),
    hasRentalLines: purchasableLines.some(
      (line) => line.product.serviceType === "rental",
    ),
  };
}
