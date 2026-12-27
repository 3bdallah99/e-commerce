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
const PHONE_REGEX = /^[+0-9][0-9\s()-]{6,19}$/;

/** Validates all untrusted checkout form inputs on the server. */
export function validateCheckoutInput(
  raw: Partial<Record<keyof CheckoutInputFields, unknown>>,
): CheckoutValidationResult {
  const values: CheckoutInputFields = {
    customerName: String(raw.customerName ?? "")
      .trim()
      .slice(0, 80),
    customerEmail: String(raw.customerEmail ?? "")
      .trim()
      .toLowerCase()
      .slice(0, 120),
    customerPhone: String(raw.customerPhone ?? "")
      .trim()
      .slice(0, 24),
    customerNotes: String(raw.customerNotes ?? "")
      .trim()
      .slice(0, 400),
  };

  const fieldErrors: CheckoutFieldErrors = {};

  if (values.customerName.length < 2) {
    fieldErrors.customerName = "يرجى إدخال الاسم الكامل (حرفين على الأقل).";
  }

  if (!EMAIL_REGEX.test(values.customerEmail)) {
    fieldErrors.customerEmail =
      "يرجى إدخال بريد إلكتروني صحيح لاستلام الأكواد وتفاصيل الطلب.";
  }

  if (values.customerPhone && !PHONE_REGEX.test(values.customerPhone)) {
    fieldErrors.customerPhone =
      "يرجى إدخال رقم هاتف صحيح بالأرقام أو ترك الحقل فارغاً.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      values,
      fieldErrors,
      formError: "يرجى مراجعة الحقول المطلوبة وتصحيح البيانات الموضحة أدناه.",
    };
  }

  return { ok: true, data: values };
}
