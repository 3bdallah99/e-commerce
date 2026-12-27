import { describe, expect, it } from "vitest";
import {
  sanitizeRedirectPath,
  validateSignInInput,
  validateSignUpInput,
} from "./validation";

describe("accounts input validation and redirect safety", () => {
  it("allows internal paths and blocks external or protocol-relative redirects", () => {
    expect(sanitizeRedirectPath("/admin")).toBe("/admin");
    expect(sanitizeRedirectPath("/checkout")).toBe("/checkout");
    expect(sanitizeRedirectPath("https://evil.example")).toBe("/account");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/account");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/account");
    expect(sanitizeRedirectPath("")).toBe("/account");
  });

  it("validates and normalizes sign-up fields", () => {
    const valid = validateSignUpInput({
      name: "  أحمد   الحربي ",
      email: "  Ahmed@Example.COM ",
      password: "StrongPassword123",
      next: "/checkout",
    });
    expect(valid).toEqual({
      ok: true,
      name: "أحمد الحربي",
      email: "ahmed@example.com",
      password: "StrongPassword123",
      nextPath: "/checkout",
    });

    const invalid = validateSignUpInput({
      name: "أ",
      email: "bad-email",
      password: "short",
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.fieldErrors.name).toBeDefined();
      expect(invalid.fieldErrors.email).toBeDefined();
      expect(invalid.fieldErrors.password).toBeDefined();
    }
  });

  it("validates sign-in credentials", () => {
    expect(
      validateSignInInput({
        email: " Admin@PlayVault.local ",
        password: "PlayVaultAdmin2026!",
        next: "/admin",
      }),
    ).toEqual({
      ok: true,
      email: "admin@playvault.local",
      password: "PlayVaultAdmin2026!",
      nextPath: "/admin",
    });

    expect(validateSignInInput({ email: "bad", password: "123" }).ok).toBe(
      false,
    );
  });
});
