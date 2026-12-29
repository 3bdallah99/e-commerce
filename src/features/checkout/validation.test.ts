import { describe, expect, it } from "vitest";
import { validateCheckoutInput } from "./validation";

describe("validateCheckoutInput", () => {
  it("accepts valid contact details and tidies the email", () => {
    const result = validateCheckoutInput({
      customerName: "أحمد علي",
      customerEmail: "  USER@Example.com ",
      customerPhone: "+966 55 123 4567",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.customerEmail).toBe("user@example.com");
    }
  });

  it("rejects malformed emails, short names, and invalid phone formats", () => {
    const result = validateCheckoutInput({
      customerName: "أ",
      customerEmail: "not-an-email",
      customerPhone: "abc123",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.customerName).toBeDefined();
      expect(result.fieldErrors.customerEmail).toBeDefined();
      expect(result.fieldErrors.customerPhone).toBeDefined();
    }
  });

  const customer = { customerName: "أحمد علي", customerEmail: "a@example.com" };

  it("saves the phone as a full number for the picked country", () => {
    const result = validateCheckoutInput({
      ...customer,
      customerPhone: "010 1234 5678",
      phoneCountry: "EG",
    });
    expect(result.ok && result.data.customerPhone).toBe("+201012345678");
  });

  it("asks for a phone only when the admin requires one", () => {
    const optional = validateCheckoutInput(customer);
    expect(optional.ok && optional.data.customerPhone).toBe("");

    const required = validateCheckoutInput(customer, {
      phone: "required",
      notes: true,
    });
    expect(required.ok ? null : required.fieldErrors).toEqual({
      customerPhone: expect.any(String),
    });
  });

  it("does not keep what the admin chose not to ask for", () => {
    const result = validateCheckoutInput(
      {
        ...customer,
        customerPhone: "not a phone",
        customerNotes: "ملاحظة",
      },
      { phone: "hidden", notes: false },
    );
    expect(result.ok && result.data).toMatchObject({
      customerPhone: "",
      customerNotes: "",
    });
  });
});
