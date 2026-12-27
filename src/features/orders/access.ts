import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const ORDER_TOKENS_COOKIE = "pv_order_tokens";
const MAX_STORED_ORDER_TOKENS = 10;

export function generateOrderNumber(now = new Date()): string {
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(now.getUTCDate()).padStart(2, "0");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `PV-${yyyy}${mm}${dd}-${suffix}`;
}

export function generateOrderAccessToken(): string {
  return randomBytes(24).toString("hex");
}

export function hashOrderAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function verifyOrderAccessToken(
  candidateToken: string | undefined,
  expectedHash: string,
): boolean {
  if (!candidateToken || !/^[0-9a-f]{48}$/i.test(candidateToken)) return false;
  if (!/^[0-9a-f]{64}$/i.test(expectedHash)) return false;

  const actualBuf = Buffer.from(hashOrderAccessToken(candidateToken), "hex");
  const expectedBuf = Buffer.from(expectedHash.toLowerCase(), "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export function deriveVerifiedOrderProof(
  orderId: string,
  accessTokenHash: string,
): string {
  return createHash("sha256")
    .update(`verified:${orderId.toLowerCase()}:${accessTokenHash}`)
    .digest("hex")
    .slice(0, 48);
}

export function isAuthorizedForOrder(
  candidateToken: string | undefined,
  orderId: string,
  accessTokenHash: string,
): boolean {
  if (!candidateToken || !/^[0-9a-f]{48}$/i.test(candidateToken)) return false;
  if (verifyOrderAccessToken(candidateToken, accessTokenHash)) return true;

  const expectedProof = deriveVerifiedOrderProof(orderId, accessTokenHash);
  const a = Buffer.from(candidateToken.toLowerCase(), "utf8");
  const b = Buffer.from(expectedProof.toLowerCase(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function parseOrderTokensCookie(
  raw: string | undefined,
): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string" && /^[0-9a-f]{48}$/i.test(value)) {
        clean[key.toLowerCase()] = value;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

const ORDER_NUMBER_PATTERN = /^PV-\d{8}-[0-9A-F]{6}$/;
const SIMPLE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ValidatedOrderLookup =
  | { ok: true; orderNumber: string; customerEmail: string }
  | { ok: false; error: string };

export function validateOrderLookupInput(
  rawOrderNumber: unknown,
  rawEmail: unknown,
): ValidatedOrderLookup {
  const orderNumber = String(rawOrderNumber ?? "")
    .trim()
    .toUpperCase();
  const customerEmail = String(rawEmail ?? "")
    .trim()
    .toLowerCase();

  if (!orderNumber || !customerEmail) {
    return {
      ok: false,
      error:
        "يرجى إدخال رقم الطلب المرجعي والبريد الإلكتروني المستخدم عند الشراء.",
    };
  }

  if (
    orderNumber.length > 32 ||
    !ORDER_NUMBER_PATTERN.test(orderNumber) ||
    customerEmail.length > 254 ||
    !SIMPLE_EMAIL_PATTERN.test(customerEmail)
  ) {
    return {
      ok: false,
      error:
        "تأكد من صيغة رقم الطلب (مثال: PV-20261227-A1B2C3) وصحة البريد الإلكتروني.",
    };
  }

  return { ok: true, orderNumber, customerEmail };
}

export function addOrderTokenToMap(
  existing: Readonly<Record<string, string>>,
  orderId: string,
  token: string,
): Record<string, string> {
  const entries = Object.entries(existing).filter(
    ([id]) => id !== orderId.toLowerCase(),
  );
  entries.push([orderId.toLowerCase(), token]);
  return Object.fromEntries(entries.slice(-MAX_STORED_ORDER_TOKENS));
}
