import {
  type CheckoutSettings,
  DEFAULT_SETTINGS,
} from "@/features/appearance/settings";
import { readPhone } from "@/lib/phone";
import { MAX_NOTES } from "./limits";

export type CheckoutInputFields = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes: string;
};

export type CheckoutFieldErrors = Partial<
  Record<keyof CheckoutInputFields, string>
>;

export type CheckoutValidationResult =
  | { ok: true; data: CheckoutInputFields }
  | {
      ok: false;
      values: CheckoutInputFields;
      fieldErrors: CheckoutFieldErrors;
      formError: string;
    };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validates all untrusted checkout form inputs on the server. `rules` is what
 * the admin asks customers for. The phone comes back as a full number.
 */
export function validateCheckoutInput(
  raw: Partial<Record<keyof CheckoutInputFields | "phoneCountry", unknown>>,
  rules: Pick<CheckoutSettings, "phone" | "notes"> = DEFAULT_SETTINGS.checkout,
): CheckoutValidationResult {
  const values: CheckoutInputFields = {
    customerName: String(raw.customerName ?? "")
      .trim()
      .slice(0, 80),
    customerEmail: String(raw.customerEmail ?? "")
      .trim()
      .toLowerCase()
      .slice(0, 120),
    // What the admin does not ask for is not kept, even if it is sent.
    customerPhone:
      rules.phone === "hidden"
        ? ""
        : String(raw.customerPhone ?? "")
            .trim()
            .slice(0, 40),
    customerNotes: rules.notes
      ? String(raw.customerNotes ?? "")
          .trim()
          .slice(0, MAX_NOTES)
      : "",
  };

  const fieldErrors: CheckoutFieldErrors = {};

  if (values.customerName.length < 2) {
    fieldErrors.customerName = "يرجى إدخال الاسم الكامل (حرفين على الأقل).";
  }

  if (!EMAIL_REGEX.test(values.customerEmail)) {
    fieldErrors.customerEmail =
      "يرجى إدخال بريد إلكتروني صحيح لاستلام الأكواد وتفاصيل الطلب.";
  }

  const phone = readPhone(values.customerPhone, raw.phoneCountry);
  if (!values.customerPhone) {
    if (rules.phone === "required") {
      fieldErrors.customerPhone = "يرجى إدخال رقم الجوال لنتواصل معك.";
    }
  } else if (!phone) {
    fieldErrors.customerPhone =
      rules.phone === "required"
        ? "الرقم غير صحيح. اختر الدولة واكتب الرقم كاملاً."
        : "الرقم غير صحيح. اختر الدولة واكتب الرقم كاملاً، أو اترك الحقل فارغاً.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      values,
      fieldErrors,
      formError: "يرجى مراجعة الحقول المطلوبة وتصحيح البيانات الموضحة أدناه.",
    };
  }

  return { ok: true, data: { ...values, customerPhone: phone ?? "" } };
}
