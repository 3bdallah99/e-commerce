import { describe, expect, it } from "vitest";
import {
  parseCartCookie,
  setCartEntryQuantity,
  upsertCartEntry,
} from "./cart-cookie";
import { type CartProductRecord, calculateCartPricing } from "./pricing";

const VBUCKS_ID = "11111111-1111-4111-8111-111111111111";
const RENTAL_ID = "22222222-2222-4222-8222-222222222222";
const SOLD_OUT_ID = "33333333-3333-4333-8333-333333333333";

const productsMap = new Map<string, CartProductRecord>([
  [
    VBUCKS_ID,
    {
      id: VBUCKS_ID,
      slug: "fortnite-vbucks-5000",
      name: "شحن 5000 عملة V-Bucks فورتنايت",
      serviceType: "topup",
      gameTitle: "Fortnite",
      platform: "جميع المنصات",
      deliveryLabel: "شحن فوري",
      rentalDuration: null,
      imageUrl: null,
      priceMinor: 13900,
      stock: 50,
    },
  ],
  [
    RENTAL_ID,
    {
      id: RENTAL_ID,
      slug: "fortnite-vip-rental",
      name: "تأجير حساب فورتنايت نادر",
      serviceType: "rental",
      gameTitle: "Fortnite",
      platform: "PC / PS5",
      deliveryLabel: "تسليم فوري",
      rentalDuration: "إيجار 7 أيام",
      imageUrl: null,
      priceMinor: 6900,
      stock: 2,
    },
  ],
  [
    SOLD_OUT_ID,
    {
      id: SOLD_OUT_ID,
      slug: "steam-rental",
      name: "تأجير حساب Steam",
      serviceType: "rental",
      gameTitle: "Steam",
      platform: "PC",
      deliveryLabel: "تسليم فوري",
      rentalDuration: "إيجار 14 يوماً",
      imageUrl: null,
      priceMinor: 7900,
      stock: 0,
    },
  ],
]);

describe("parseCartCookie & stock clamping", () => {
  it("ignores invalid JSON, non-UUIDs, fractional quantities, and injected price fields", () => {
    expect(parseCartCookie("not-json")).toEqual([]);
    const parsed = parseCartCookie(
      JSON.stringify([
        { productId: "bad-id", quantity: 2 },
        { productId: VBUCKS_ID, quantity: 1.5 },
        { productId: VBUCKS_ID, quantity: -1 },
        { productId: VBUCKS_ID, quantity: 2, priceMinor: 1 },
        { productId: VBUCKS_ID, quantity: 3 },
      ]),
    );
    expect(parsed).toEqual([{ productId: VBUCKS_ID, quantity: 5 }]);
  });

  it("clamps quantities against live available stock and per-item limit", () => {
    const step1 = upsertCartEntry([], RENTAL_ID, 5, 2);
    expect(step1).toEqual([{ productId: RENTAL_ID, quantity: 2 }]);

    const removed = setCartEntryQuantity(step1, RENTAL_ID, 0, 2);
    expect(removed).toEqual([]);
  });
});

describe("calculateCartPricing", () => {
  it("converts unit prices in integer minor units and ensures line totals sum to order total", () => {
    const cart = calculateCartPricing(
      [
        { productId: VBUCKS_ID, quantity: 2 },
        { productId: RENTAL_ID, quantity: 4 },
      ],
      productsMap,
      { currency: "EGP", rate: 14.3692 },
    );

    // Rental stock is 2, so requested 4 is clamped to 2 and flagged.
    expect(cart.lines[1]?.effectiveQuantity).toBe(2);
    expect(cart.lines[1]?.stockAdjusted).toBe(true);
    expect(cart.totalUnits).toBe(4);
    expect(cart.requiresPlayerAccount).toBe(true);
    expect(cart.hasRentalLines).toBe(true);

    const sumOfLines = cart.lines.reduce((s, l) => s + l.lineTotalMinor, 0);
    expect(cart.subtotalMinor).toBe(sumOfLines);
    expect(cart.totalMinor).toBe(sumOfLines);
  });

  it("flags out-of-stock lines and excludes them from payable totals", () => {
    const cart = calculateCartPricing(
      [{ productId: SOLD_OUT_ID, quantity: 1 }],
      productsMap,
      { currency: "SAR", rate: 1 },
    );

    expect(cart.hasOutOfStockLines).toBe(true);
    expect(cart.totalUnits).toBe(0);
    expect(cart.totalMinor).toBe(0);
  });
});
