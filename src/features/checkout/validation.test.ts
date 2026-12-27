import { describe, expect, it } from "vitest";
import { validateCheckoutInput } from "./validation";

describe("validateCheckoutInput", () => {
  it("requires playerAccountId when cart includes top-up packages", () => {
    const result = validateCheckoutInput(
      {
        customerName: "أحمد علي",
        customerEmail: "USER@Example.com ",
        playerAccountId: "",
      },
      { requiresPlayerAccount: true },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.playerAccountId).toBeDefined();
    }
  });

  it("allows empty playerAccountId when purchasing standalone digital games", () => {
    const result = validateCheckoutInput(
      {
        customerName: "أحمد علي",
        customerEmail: "  USER@Example.com ",
        customerPhone: "+966 55 123 4567",
        playerAccountId: "",
      },
      { requiresPlayerAccount: false },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.customerEmail).toBe("user@example.com");
      expect(result.data.playerAccountId).toBe("");
    }
  });

  it("rejects malformed emails, short names, and invalid phone formats", () => {
    const result = validateCheckoutInput(
      {
        customerName: "أ",
        customerEmail: "not-an-email",
        customerPhone: "abc123",
      },
      { requiresPlayerAccount: false },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.customerName).toBeDefined();
      expect(result.fieldErrors.customerEmail).toBeDefined();
      expect(result.fieldErrors.customerPhone).toBeDefined();
    }
  });
});
