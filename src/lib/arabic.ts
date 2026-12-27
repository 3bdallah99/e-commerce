/** Turns Arabic and Persian digits into 0-9 and drops invisible characters. */
export function toLatinDigits(value: string) {
  return value
    .replace(/\p{Cf}/gu, "")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
}

/** Makes spellings that people mix up equal, such as "إيجار" and "ايجار". */
export function normalizeForSearch(value: string) {
  return toLatinDigits(value)
    .toLocaleLowerCase("ar")
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}
