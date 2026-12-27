import { describe, expect, it } from "vitest";
import {
  addOrderTokenToMap,
  deriveVerifiedOrderProof,
  generateOrderAccessToken,
  generateOrderNumber,
  hashOrderAccessToken,
  isAuthorizedForOrder,
  parseOrderTokensCookie,
  validateOrderLookupInput,
} from "./access";

describe("order numbers and viewer authorization tokens", () => {
  it("formats order numbers cleanly with 0-9 digits and PV prefix", () => {
    const num = generateOrderNumber(new Date("2026-12-27T00:00:00Z"));
    expect(num).toMatch(/^PV-20261227-[0-9A-F]{6}$/);
  });

  it("authorizes both the creator token and email-verified derived proof, rejecting others", () => {
    const orderId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const otherOrderId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const token = generateOrderAccessToken();
    const hash = hashOrderAccessToken(token);

    expect(isAuthorizedForOrder(token, orderId, hash)).toBe(true);

    const emailProof = deriveVerifiedOrderProof(orderId, hash);
    expect(isAuthorizedForOrder(emailProof, orderId, hash)).toBe(true);
    expect(isAuthorizedForOrder(emailProof, otherOrderId, hash)).toBe(false);
    expect(
      isAuthorizedForOrder(generateOrderAccessToken(), orderId, hash),
    ).toBe(false);
    expect(isAuthorizedForOrder(undefined, orderId, hash)).toBe(false);
  });

  it("normalizes valid lookup inputs and rejects malformed order numbers or emails", () => {
    expect(
      validateOrderLookupInput(
        "  pv-20261227-a1b2c3 ",
        "  Player@Example.COM ",
      ),
    ).toEqual({
      ok: true,
      orderNumber: "PV-20261227-A1B2C3",
      customerEmail: "player@example.com",
    });

    expect(validateOrderLookupInput("", "player@example.com").ok).toBe(false);
    expect(
      validateOrderLookupInput("DROP TABLE orders", "player@example.com").ok,
    ).toBe(false);
    expect(
      validateOrderLookupInput("PV-20261227-A1B2C3", "not-an-email").ok,
    ).toBe(false);
  });

  it("caps stored order cookie tokens at 10 entries and filters malformed tokens", () => {
    let map: Record<string, string> = {};
    for (let i = 0; i < 12; i++) {
      map = addOrderTokenToMap(map, `order-${i}`, generateOrderAccessToken());
    }
    const reparsed = parseOrderTokensCookie(
      JSON.stringify({ ...map, injected: "short-bad-token" }),
    );
    expect(Object.keys(reparsed)).toHaveLength(10);
    expect(reparsed["order-0"]).toBeUndefined();
    expect(reparsed["order-11"]).toBeDefined();
    expect(reparsed.injected).toBeUndefined();
  });
});
