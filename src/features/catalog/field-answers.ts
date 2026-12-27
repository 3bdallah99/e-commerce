import type { OrderAnswer, productFields } from "@/db/schema";
import { toLatinDigits } from "@/lib/arabic";

export type ProductField = Pick<
  typeof productFields.$inferSelect,
  "id" | "label" | "type" | "required" | "options"
>;

/** The longest answer accepted for each type the customer types in. */
export const MAX_LENGTH = { short_text: 200, long_text: 2000, number: 30 };

/** Nothing but spaces and invisible characters such as direction marks. */
const BLANK = /^[\s\p{Cf}]*$/u;

function checkAnswer(
  field: ProductField,
  raw: string,
): { value: string } | { error: string } {
  if (field.type === "select") {
    return field.options.includes(raw)
      ? { value: raw }
      : { error: "اختر قيمة من القائمة." };
  }

  // Browsers send line breaks as two characters but count them as one.
  const text = raw.replace(/\r\n/g, "\n").trim();
  const max = MAX_LENGTH[field.type];
  if (text.length > max) {
    return { error: `الإجابة طويلة جدًا. الحد الأقصى ${max} حرف.` };
  }
  if (field.type !== "number") return { value: text };

  // Stays text, so a leading zero or a long number is kept as typed.
  const number = toLatinDigits(text).replace(/٫/g, ".");
  return /^-?\d+(\.\d+)?$/.test(number)
    ? { value: number }
    : { error: "اكتب رقمًا فقط، مثل 12 أو 2.5." };
}

/**
 * Checks what a customer entered against the product's fields from the database.
 * `input` is untrusted and keyed by field id. Unknown keys are ignored, and
 * optional fields left blank are omitted from the answers.
 */
export function checkAnswers(
  fields: ProductField[],
  input: Record<string, unknown>,
) {
  const answers: OrderAnswer[] = [];
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const raw = input[field.id];
    if (typeof raw !== "string" || BLANK.test(raw)) {
      if (field.required) errors[field.id] = "هذا الحقل مطلوب.";
      continue;
    }
    const result = checkAnswer(field, raw);
    if ("error" in result) errors[field.id] = result.error;
    else {
      answers.push({
        fieldId: field.id,
        label: field.label,
        value: result.value,
      });
    }
  }

  return { answers, errors, ok: Object.keys(errors).length === 0 };
}
