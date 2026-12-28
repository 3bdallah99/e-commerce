import { describe, expect, it } from "vitest";
import {
  formatMinorToSarInput,
  parseNonNegativeStock,
  parseSarToMinor,
  validateAdminProductInput,
  validateFulfillmentInput,
  validateProductFields,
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

    for (const unsafePath of [
      "//evil.example/a.svg",
      "/\\evil.example/a.svg",
      "/\t/evil.example/a.svg",
    ]) {
      const badImage = validateAdminProductInput({
        slug: "pubg-mobile-uc-1800",
        name: "منتج تجريبي",
        description: "",
        serviceType: "topup",
        gameTitle: "PUBG",
        platform: "Android",
        deliveryLabel: "شحن فوري",
        rentalDuration: "",
        imageUrl: unsafePath,
        bannerUrl: "",
        priceSar: "10",
        stock: "5",
        featured: false,
        active: true,
      });
      expect(badImage.ok, JSON.stringify(unsafePath)).toBe(false);

      const badBanner = validateAdminProductInput({
        slug: "pubg-mobile-uc-1800",
        name: "منتج تجريبي",
        description: "",
        serviceType: "topup",
        gameTitle: "PUBG",
        platform: "Android",
        deliveryLabel: "شحن فوري",
        rentalDuration: "",
        imageUrl: "",
        bannerUrl: unsafePath,
        priceSar: "10",
        stock: "5",
        featured: false,
        active: true,
      });
      expect(badBanner.ok, JSON.stringify(unsafePath)).toBe(false);
    }
  });

  it("validates fulfillment updates and computes preset rental expiry timestamps", () => {
    const now = Date.now();
    const res = validateFulfillmentInput({
      fulfillmentStatus: "fulfilled",
      fulfillmentNote: "  تم شحن الباقة بنجاح ",
      rentalExpiresAt: "",
      rentalPresetDays: "7",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.fulfillmentNote).toBe("تم شحن الباقة بنجاح");
      expect(res.data.rentalExpiresAt).not.toBeNull();
      expect(res.data.rentalExpiresAt?.getTime()).toBeGreaterThan(
        now + 6 * 24 * 60 * 60 * 1000,
      );
    }
  });
});

describe("validateProductFields", () => {
  const question = {
    id: null,
    label: " معرّف اللاعب ",
    type: "number",
    required: true,
    options: [],
  };
  const check = (fields: unknown) =>
    validateProductFields(JSON.stringify(fields));

  it("trims labels and drops options from anything but a list", () => {
    expect(check([{ ...question, options: ["x"] }])).toEqual({
      ok: true,
      data: [{ ...question, label: "معرّف اللاعب", options: [] }],
    });
  });

  it("removes blank and repeated choices", () => {
    const result = check([
      { ...question, type: "select", options: ["عادي", " عادي ", "", "سريع"] },
    ]);
    expect(result.ok && result.data[0].options).toEqual(["عادي", "سريع"]);
  });

  it.each([
    ["no label", [{ ...question, label: "  " }]],
    ["an unknown type", [{ ...question, type: "toString" }]],
    [
      "a list with one choice",
      [{ ...question, type: "select", options: ["أ"] }],
    ],
    [
      "a list with non-string choices",
      [{ ...question, type: "select", options: [null, "سريع"] }],
    ],
    [
      "a list with numeric choices",
      [{ ...question, type: "select", options: [1, 2] }],
    ],
    ["an empty question", [null]],
    ["too many questions", Array(11).fill(question)],
    ["something else than a list", { a: 1 }],
  ])("rejects %s", (_name, fields) => {
    expect(check(fields).ok).toBe(false);
  });

  it("rejects missing or broken JSON instead of deleting every question", () => {
    expect(validateProductFields(null).ok).toBe(false);
    expect(validateProductFields("[").ok).toBe(false);
  });
});
