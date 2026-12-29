import { MESSAGE_STATUSES } from "@/db/schema";
import {
  type CheckoutSettings,
  PHONE_RULES,
  type Transfer,
} from "@/features/appearance/settings";
import { hasStrayBrace } from "@/features/orders/delivery-message";
import { normalizeForSearch, toLatinDigits } from "@/lib/arabic";
import { type Checked, checked, InvalidInput, type Raw, text } from "../input";
import { isSlug, validateProductFields } from "../validation";
import { MAX } from "./limits";

/** One of the known values, such as the rule for the phone. */
function oneOf<T extends string>(
  options: readonly T[],
  value: unknown,
  message: string,
): T {
  const found = options.find((option) => option === value);
  if (!found) throw new InvalidInput(message);
  return found;
}

/** `newId` makes the id of a question that is not saved yet. */
export function validateCheckoutSettings(
  raw: Raw,
  newId: () => string,
): Checked<CheckoutSettings> {
  return checked(() => {
    const phone = oneOf(PHONE_RULES, raw.phone, "اختر حالة رقم الجوال.");
    const fields = validateProductFields(raw.fields);
    if (!fields.ok) throw new InvalidInput(fields.error);

    // Answers are sent by id, so two questions must never share one.
    const used = new Set<string>();
    return {
      phone,
      notes: raw.notes === "on",
      fields: fields.data.map(({ id, ...field }) => {
        const own = id && !used.has(id) ? id : newId();
        used.add(own);
        return { id: own, ...field };
      }),
    };
  });
}

export function validateTransfer(raw: Raw): Checked<Transfer> {
  return checked(() => {
    const enabled = raw.enabled === "on";
    const instructions = text(
      raw.instructions,
      "تعليمات التحويل",
      MAX.instructions,
    );
    if (enabled && !instructions) {
      throw new InvalidInput("اكتب تعليمات التحويل قبل تفعيله.");
    }
    return { enabled, instructions };
  });
}

export type ValidatedMessage = {
  name: string;
  body: string;
  /** Null for every category. Only the database knows whether one exists. */
  categorySlug: string | null;
  fulfillmentStatus: (typeof MESSAGE_STATUSES)[number];
};

export function validateMessage(raw: Raw): Checked<ValidatedMessage> {
  return checked(() => {
    const name = text(raw.name, "اسم الرسالة", MAX.messageName, 2);
    const body = text(raw.body, "نص الرسالة", MAX.messageBody, 2);
    if (hasStrayBrace(body)) {
      throw new InvalidInput(
        "بين القوسين { } اكتب اسم الخانة بأحرف عربية فقط، مثل {الكود}.",
      );
    }
    const categorySlug = String(raw.categorySlug ?? "").trim();
    if (categorySlug && !isSlug(categorySlug)) {
      throw new InvalidInput("اختر قسماً من القائمة.");
    }
    return {
      name,
      body,
      categorySlug: categorySlug || null,
      fulfillmentStatus: oneOf(
        MESSAGE_STATUSES,
        raw.fulfillmentStatus,
        "اختر حالة الطلب بعد الرسالة.",
      ),
    };
  });
}

/** The number of a transfer the way it is shown on the order. */
export function normalizeReference(raw: unknown): string {
  return toLatinDigits(typeof raw === "string" ? raw : "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/**
 * The same text for one transfer however it was typed, so it is noticed when
 * it is used for a second order: "FT-123", "ft 123" and "FT123" are equal.
 */
export function referenceKey(raw: unknown): string {
  return normalizeForSearch(typeof raw === "string" ? raw : "").replace(
    /[^\p{L}\p{N}]/gu,
    "",
  );
}

export function validatePayment(
  raw: Raw,
): Checked<{ reference: string; key: string }> {
  return checked(() => {
    const reference = normalizeReference(raw.reference);
    const key = referenceKey(reference);
    if (key.length < 3) {
      throw new InvalidInput("اكتب رقم العملية أو اسم صاحب التحويل.");
    }
    if (reference.length > MAX.reference) {
      throw new InvalidInput(
        `رقم العملية طويل. الحد الأقصى ${MAX.reference} حرف.`,
      );
    }
    if (raw.received !== "on") {
      throw new InvalidInput("أكّد أن المبلغ وصلك كاملاً قبل الحفظ.");
    }
    return { reference, key };
  });
}
