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
});
