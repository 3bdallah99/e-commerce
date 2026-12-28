const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Only used to resolve relative paths; ".invalid" can never be a real site.
const PLACEHOLDER_ORIGIN = "https://store.invalid";

export function sanitizeRedirectPath(
  raw: unknown,
  fallback = "/account",
): string {
  const value = String(raw ?? "").trim();
  // Browsers drop tabs and newlines from URLs, so "/<tab>/evil.example" would
  // open another site.
  if (
    !value.startsWith("/") ||
    value.includes("\\") ||
    /\p{Cc}/u.test(value) ||
    !URL.canParse(value, PLACEHOLDER_ORIGIN)
  ) {
    return fallback;
  }

  // Resolve the path as a browser does and check that it stays on this site.
  const url = new URL(value, PLACEHOLDER_ORIGIN);
  if (url.origin !== PLACEHOLDER_ORIGIN || url.pathname.startsWith("//")) {
    return fallback;
  }
  return value;
}

export type SignInInputResult =
  | { ok: true; email: string; password: string; nextPath: string }
  | { ok: false; error: string };

export function validateSignInInput(input: {
  email: unknown;
  password: unknown;
  next?: unknown;
}): SignInInputResult {
  const email = String(input.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(input.password ?? "");
  const nextPath = sanitizeRedirectPath(input.next, "/account");

  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    return {
      ok: false,
      error: "يرجى إدخال بريد إلكتروني صحيح.",
    };
  }

  if (password.length < 8 || password.length > 128) {
    return {
      ok: false,
      error: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    };
  }

  return { ok: true, email, password, nextPath };
}

export type SignUpInputResult =
  | {
      ok: true;
      name: string;
      email: string;
      password: string;
      nextPath: string;
    }
  | {
      ok: false;
      fieldErrors: Partial<Record<"name" | "email" | "password", string>>;
    };

export function validateSignUpInput(input: {
  name: unknown;
  email: unknown;
  password: unknown;
  next?: unknown;
}): SignUpInputResult {
  const name = String(input.name ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const email = String(input.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(input.password ?? "");
  const nextPath = sanitizeRedirectPath(input.next, "/account");

  const fieldErrors: Partial<Record<"name" | "email" | "password", string>> =
    {};

  if (name.length < 2 || name.length > 80) {
    fieldErrors.name = "يرجى كتابة الاسم الكامل (حرفين على الأقل).";
  }

  if (!email || !EMAIL_PATTERN.test(email) || email.length > 254) {
    fieldErrors.email = "يرجى إدخال بريد إلكتروني صحيح.";
  }

  if (password.length < 8) {
    fieldErrors.password =
      "يجب أن تتكون كلمة المرور من 8 أحرف أو أرقام على الأقل.";
  } else if (password.length > 128) {
    fieldErrors.password = "كلمة المرور طويلة جداً.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return { ok: true, name, email, password, nextPath };
}
