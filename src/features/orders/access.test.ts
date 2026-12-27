import { describe, expect, it } from "vitest";
import {
  deriveVerifiedOrderProof,
  generateOrderAccessToken,
  generateOrderNumber,
  hashOrderAccessToken,
  isAuthorizedForOrder,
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
});
