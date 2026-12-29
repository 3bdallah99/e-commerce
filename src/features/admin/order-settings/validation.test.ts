import { describe, expect, it } from "vitest";
import type { Checked } from "../input";
import {
  normalizeReference,
  referenceKey,
  validateCheckoutSettings,
  validateMessage,
  validatePayment,
  validateTransfer,
} from "./validation";

const ID = "3f2b8c1e-6a0d-4b57-9c3e-2f1a7d8e9b10";
const NEW_ID = "00000000-0000-4000-8000-000000000001";

function data<T>(result: Checked<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

const field = (changes: object) => ({
  id: null,
  label: "حساب ديسكورد",
  helpText: "",
  type: "short_text",
  required: false,
  options: [],
  ...changes,
});

describe("validateCheckoutSettings", () => {
  const check = (raw: object) => {
    let next = 0;
    return validateCheckoutSettings(
      { phone: "optional", notes: "on", fields: "[]", ...raw },
      () => `${NEW_ID.slice(0, -1)}${++next}`,
    );
  };

  it("reads the rule for the phone and whether to ask for notes", () => {
    expect(data(check({}))).toEqual({
      phone: "optional",
      notes: true,
      fields: [],
    });
    expect(data(check({ phone: "required", notes: null }))).toMatchObject({
      phone: "required",
      notes: false,
    });
    expect(check({ phone: "maybe" }).ok).toBe(false);
  });

  it("keeps the id of a saved question and never uses one twice", () => {
    const fields = JSON.stringify([
      field({ id: ID }),
      field({ id: ID, label: "نسخة" }),
      field({ id: "not-an-id", label: "جديد" }),
    ]);
    const ids = data(check({ fields })).fields.map(({ id }) => id);
    expect(ids[0]).toBe(ID);
    expect(new Set(ids).size).toBe(3);
    expect(ids).not.toContain("not-an-id");
  });

  it("refuses a question without a name", () => {
    expect(check({ fields: JSON.stringify([field({ label: " " })]) }).ok).toBe(
      false,
    );
  });
});

describe("validateTransfer", () => {
  it("cannot be switched on without telling customers where to pay", () => {
    expect(validateTransfer({ enabled: "on", instructions: "  " }).ok).toBe(
      false,
    );
    expect(
      data(validateTransfer({ enabled: "on", instructions: " البنك: س " })),
    ).toEqual({ enabled: true, instructions: "البنك: س" });
    expect(
      data(validateTransfer({ enabled: null, instructions: "" })).enabled,
    ).toBe(false);
  });
});

describe("validateMessage", () => {
  const message = {
    name: "كود التفعيل",
    body: "الكود: {الكود}",
    categorySlug: "",
    fulfillmentStatus: "fulfilled",
  };

  it("accepts a message for one category or for all of them", () => {
    expect(data(validateMessage(message)).categorySlug).toBeNull();
    expect(
      data(validateMessage({ ...message, categorySlug: "game" })).categorySlug,
    ).toBe("game");
  });

  it("refuses a blank that could never be filled in", () => {
    for (const body of ["الكود: {code}", "الكود: {الكود"]) {
      expect(validateMessage({ ...message, body }).ok).toBe(false);
    }
  });

  it("refuses a status that does not come from a message", () => {
    for (const fulfillmentStatus of ["pending", "paid", null]) {
      expect(validateMessage({ ...message, fulfillmentStatus }).ok).toBe(false);
    }
  });
});

describe("validatePayment", () => {
  it("needs a reference and the admin's word that the money arrived", () => {
    expect(
      data(validatePayment({ reference: " ft-١٢٣ ", received: "on" })),
    ).toEqual({ reference: "FT-123", key: "ft123" });
    expect(validatePayment({ reference: "FT-123", received: null }).ok).toBe(
      false,
    );
    expect(validatePayment({ reference: "  ", received: "on" }).ok).toBe(false);
    expect(validatePayment({ reference: "- -- -", received: "on" }).ok).toBe(
      false,
    );
  });

  it("knows one transfer however it was typed", () => {
    for (const typed of ["FT123", "ft 123", "FT-123", "ft_1.2/3", "FT ١٢٣"]) {
      expect(referenceKey(typed)).toBe("ft123");
    }
    expect(referenceKey("أحمد  عليّ")).toBe(referenceKey("احمد علي"));
    expect(referenceKey("FT124")).not.toBe(referenceKey("FT123"));
  });

  it("writes one transfer the same way however it was typed", () => {
    expect(normalizeReference("\u200fft ١٢  ٣\n")).toBe(
      normalizeReference("FT 12 3"),
    );
  });
});
