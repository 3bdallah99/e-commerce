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

  it("blocks redirects that hide an external address", () => {
    // Browsers drop tabs and newlines, so "/<tab>/evil.example" becomes
    // "//evil.example", which is another site.
    const hiddenExternalPaths = [
      "/\t/evil.example",
      "/\n/evil.example",
      "/\r/evil.example",
      "/\t\n/evil.example/orders",
      "\t//evil.example",
      "/\t\\evil.example",
      "/orders\u0000",
      "/.//evil.example",
      "/orders/..//evil.example",
    ];
    for (const path of hiddenExternalPaths) {
      expect(sanitizeRedirectPath(path), JSON.stringify(path)).toBe("/account");
    }

    const signIn = validateSignInInput({
      email: "buyer@example.com",
      password: "StrongPassword123",
      next: "/\t/evil.example",
    });
    expect(signIn).toMatchObject({ ok: true, nextPath: "/account" });

    const signUp = validateSignUpInput({
      name: "أحمد الحربي",
      email: "buyer@example.com",
      password: "StrongPassword123",
      next: "/\t/evil.example",
    });
    expect(signUp).toMatchObject({ ok: true, nextPath: "/account" });
  });

  it("keeps the query and hash of internal paths", () => {
    for (const path of [
      "/orders/PV-1?tab=items#top",
      "/products?q=ps%20plus",
      "/products?q=شحن",
      "/sign-in?next=https://example.com",
    ]) {
      expect(sanitizeRedirectPath(path)).toBe(path);
    }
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
