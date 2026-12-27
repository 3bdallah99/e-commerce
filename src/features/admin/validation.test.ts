import { describe, expect, it } from "vitest";
import {
  formatMinorToSarInput,
  parseNonNegativeStock,
  parseSarToMinor,
  validateAdminProductInput,
  validateFulfillmentInput,
} from "./validation";

describe("admin SAR minor-unit and stock validation", () => {
  it("parses SAR prices into exact integer halalas without floating-point drift", () => {
    expect(parseSarToMinor("19.99")).toBe(1999);
    expect(parseSarToMinor("185")).toBe(18500);
    expect(parseSarToMinor("5.9")).toBe(590);
    expect(parseSarToMinor("0.05")).toBe(5);
    expect(parseSarToMinor("-10")).toBeNull();
    expect(parseSarToMinor("12.999")).toBeNull();
    expect(parseSarToMinor("abc")).toBeNull();
    expect(formatMinorToSarInput(18500)).toBe("185.00");
    expect(formatMinorToSarInput(590)).toBe("5.90");
  });

  it("validates stock integers and rejects negative or fractional values", () => {
    expect(parseNonNegativeStock("0")).toBe(0);
    expect(parseNonNegativeStock("45")).toBe(45);
    expect(parseNonNegativeStock("-1")).toBeNull();
    expect(parseNonNegativeStock("3.5")).toBeNull();
  });

  it("validates admin product payloads and rejects non-English slugs or invalid image paths", () => {
    const valid = validateAdminProductInput({
      slug: "pubg-mobile-uc-1800",
      name: "شحن 1800 شدة PUBG Mobile UC",
      description: "شحن فوري بمعرّف اللاعب",
      serviceType: "topup",
      gameTitle: "PUBG Mobile",
      platform: "Android / iOS",
      deliveryLabel: "شحن فوري",
      rentalDuration: "",
      imageUrl: "/products/pubg-uc-3850.svg",
      bannerUrl: "",
      priceSar: "92.50",
      stock: "30",
      featured: "on",
      active: "true",
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.priceMinor).toBe(9250);
      expect(valid.data.stock).toBe(30);
      expect(valid.data.featured).toBe(true);
      expect(valid.data.active).toBe(true);
    }

    const badSlug = validateAdminProductInput({
      slug: "رابط عربي",
      name: "منتج تجريبي",
      description: "",
      serviceType: "topup",
      gameTitle: "PUBG",
      platform: "Android",
      deliveryLabel: "شحن فوري",
      rentalDuration: "",
      imageUrl: "",
      bannerUrl: "",
      priceSar: "10",
      stock: "5",
      featured: false,
      active: true,
    });
    expect(badSlug.ok).toBe(false);
  });

  it("validates fulfillment updates and computes preset rental expiry timestamps", () => {
    const now = Date.now();
    const res = validateFulfillmentInput({
      fulfillmentStatus: "fulfilled",
      playerAccountId: "  5182930411 ",
      fulfillmentNote: "  تم شحن الباقة بنجاح ",
      rentalExpiresAt: "",
      rentalPresetDays: "7",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.playerAccountId).toBe("5182930411");
      expect(res.data.fulfillmentNote).toBe("تم شحن الباقة بنجاح");
      expect(res.data.rentalExpiresAt).not.toBeNull();
      expect(res.data.rentalExpiresAt?.getTime()).toBeGreaterThan(
        now + 6 * 24 * 60 * 60 * 1000,
      );
    }
  });
});
