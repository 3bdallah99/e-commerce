import { describe, expect, it } from "vitest";
import { isCategorySlug, validateCategoryInput } from "./category-validation";

const valid = {
  name: " بطاقات الهدايا ",
  badge: "",
  summary: "بطاقات رقمية تصلك فور الدفع.",
  ctaLabel: "اشترِ البطاقة",
  icon: "gift",
  color: "ok",
  saleKind: "permanent",
  fields: JSON.stringify([
    {
      id: "0b0f6f0e-7a55-4a56-9d43-0d8c3c1f7a11",
      label: "البريد الإلكتروني",
      helpText: "",
      type: "short_text",
      required: true,
      options: [],
    },
  ]),
  deliverySteps: JSON.stringify([{ title: "ادفع", detail: "" }]),
  visible: "on",
};

describe("validateCategoryInput", () => {
  it("cleans a valid category and uses its name when it has no badge", () => {
    expect(validateCategoryInput(valid)).toEqual({
      ok: true,
      data: {
        name: "بطاقات الهدايا",
        badge: "بطاقات الهدايا",
        summary: "بطاقات رقمية تصلك فور الدفع.",
        ctaLabel: "اشترِ البطاقة",
        icon: "gift",
        color: "ok",
        saleKind: "permanent",
        // Without the id: every product gets fields of its own.
        defaultFields: [
          {
            label: "البريد الإلكتروني",
            helpText: "",
            type: "short_text",
            required: true,
            options: [],
          },
        ],
        deliverySteps: [{ title: "ادفع", detail: "" }],
        hidden: false,
      },
    });
  });

  it("hides the category when its box is not ticked", () => {
    const result = validateCategoryInput({ ...valid, visible: null });
    expect(result.ok && result.data.hidden).toBe(true);
  });

  it.each([
    ["an empty name", { name: "  " }],
    ["a long name", { name: "ق".repeat(31) }],
    ["a long badge", { badge: "ق".repeat(31) }],
    ["a long summary", { summary: "ق".repeat(121) }],
    ["no text for the buy button", { ctaLabel: "" }],
    ["an unknown icon", { icon: "rocket" }],
    ["an unknown colour", { color: "red; background: url(x)" }],
    ["a colour every object has", { color: "constructor" }],
    ["an unknown sale kind", { saleKind: "free" }],
    ["fields that are not a list", { fields: "{}" }],
    ["a field without a label", { fields: '[{"label":"","type":"text"}]' }],
    ["a step without a title", { deliverySteps: '[{"title":""}]' }],
    ["steps that are not JSON", { deliverySteps: "nope" }],
    ["missing steps", { deliverySteps: null }],
  ])("refuses %s", (_, change) => {
    const result = validateCategoryInput({ ...valid, ...change });
    expect(result.ok).toBe(false);
  });
});

describe("isCategorySlug", () => {
  it.each(["topup", "gift-cards", "ps5"])("accepts %j", (slug) => {
    expect(isCategorySlug(slug)).toBe(true);
  });

  // "new" is the page that adds a category.
  it.each(["", "new", "بطاقات", "Gift", "a b", "a/b", "a".repeat(41)])(
    "refuses %j",
    (slug) => {
      expect(isCategorySlug(slug)).toBe(false);
    },
  );
});
