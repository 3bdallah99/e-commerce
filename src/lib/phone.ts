import { toLatinDigits } from "./arabic";

/**
 * People often keep the 0 that starts a number at home after the country code.
 * In these countries (the Arab ones, the UK, France, Germany and Turkey) no
 * number has it there, but in others, such as Italy, it belongs to the number.
 */
const EXTRA_ZERO = /^(20|21[12368]|249|96[1-8]|97[0-4]|33|44|49|90)0+/;

type PhoneCountry = {
  name: string;
  /** Digits that come before the number when calling from abroad. */
  code: string;
  /** The shortest and longest number in the country, without a leading 0. */
  length: readonly [number, number];
  /** The way people there write a mobile number. */
  example: string;
};

/** The countries a customer can pick, in the order they are listed. */
export const PHONE_COUNTRIES = {
  SA: {
    name: "السعودية",
    code: "966",
    length: [9, 9],
    example: "051 234 5678",
  },
  EG: { name: "مصر", code: "20", length: [8, 10], example: "010 1234 5678" },
  AE: {
    name: "الإمارات",
    code: "971",
    length: [8, 9],
    example: "050 123 4567",
  },
  KW: { name: "الكويت", code: "965", length: [8, 8], example: "5123 4567" },
  QA: { name: "قطر", code: "974", length: [8, 8], example: "3312 3456" },
  BH: { name: "البحرين", code: "973", length: [8, 8], example: "3600 1234" },
  OM: { name: "عُمان", code: "968", length: [8, 8], example: "9212 3456" },
  JO: { name: "الأردن", code: "962", length: [8, 9], example: "079 012 3456" },
  PS: { name: "فلسطين", code: "970", length: [8, 9], example: "059 912 3456" },
  LB: { name: "لبنان", code: "961", length: [7, 8], example: "71 123 456" },
  SY: { name: "سوريا", code: "963", length: [8, 9], example: "094 456 7890" },
  IQ: {
    name: "العراق",
    code: "964",
    length: [8, 10],
    example: "0791 234 5678",
  },
  YE: { name: "اليمن", code: "967", length: [7, 9], example: "071 234 5678" },
  SD: { name: "السودان", code: "249", length: [9, 9], example: "091 123 1234" },
  LY: { name: "ليبيا", code: "218", length: [8, 9], example: "091 234 5678" },
  TN: { name: "تونس", code: "216", length: [8, 8], example: "20 123 456" },
  DZ: {
    name: "الجزائر",
    code: "213",
    length: [8, 9],
    example: "0551 23 45 67",
  },
  MA: { name: "المغرب", code: "212", length: [9, 9], example: "0650 123456" },
  TR: { name: "تركيا", code: "90", length: [10, 10], example: "0501 234 5678" },
  GB: {
    name: "بريطانيا",
    code: "44",
    length: [9, 10],
    example: "07400 123456",
  },
  DE: {
    name: "ألمانيا",
    code: "49",
    length: [7, 11],
    example: "01512 3456789",
  },
  FR: { name: "فرنسا", code: "33", length: [9, 9], example: "06 12 34 56 78" },
  US: {
    name: "أمريكا وكندا",
    code: "1",
    length: [10, 10],
    example: "201 555 0123",
  },
} as const satisfies Record<string, PhoneCountry>;

export type PhoneCountryKey = keyof typeof PHONE_COUNTRIES;

/** Chosen when the customer's country is not in the list. */
export const OTHER_COUNTRY = "other";

export function isPhoneCountry(value: unknown): value is PhoneCountryKey {
  return typeof value === "string" && Object.hasOwn(PHONE_COUNTRIES, value);
}

/** The choice a customer's form starts with, from where they seem to be. */
export function phoneCountryFor(visitorCountry: string | null): string {
  if (visitorCountry === null) return "SA";
  if (visitorCountry === "CA") return "US";
  return isPhoneCountry(visitorCountry) ? visitorCountry : OTHER_COUNTRY;
}

/** Without the marks people put between the digits, such as "(+966) 51-234". */
function digitsOf(typed: string) {
  return toLatinDigits(typed).replace(/[\s().\-/]/g, "");
}

/**
 * The digits of a number typed with its country code, as WhatsApp links need
 * it. Null when it cannot be a full number.
 */
export function fullPhoneDigits(typed: string): string | null {
  const digits = digitsOf(typed)
    .replace(/^(?:\+|00)/, "")
    .replace(EXTRA_ZERO, "$1");
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : null;
}

const hasLength = (digits: string, [min, max]: readonly [number, number]) =>
  digits.length >= min && digits.length <= max;

/**
 * The full number, such as +966512345678, from what a customer typed and the
 * country they picked. A number typed with its own country code keeps it.
 * Null when it is not a number we could call or write to.
 */
export function readPhone(typed: string, country: unknown): string | null {
  const digits = digitsOf(typed);

  if (/^(?:\+|00)/.test(digits)) {
    const full = fullPhoneDigits(digits);
    if (!full) return null;
    const known = Object.values(PHONE_COUNTRIES).find(({ code }) =>
      full.startsWith(code),
    );
    return !known || hasLength(full.slice(known.code.length), known.length)
      ? `+${full}`
      : null;
  }

  if (!isPhoneCountry(country) || !/^\d+$/.test(digits)) return null;
  const { code, length } = PHONE_COUNTRIES[country];
  const national = digits.replace(/^0+/, "");
  if (hasLength(national, length)) return `+${code}${national}`;

  // Typed with the country code, but without the + before it.
  if (!national.startsWith(code)) return null;
  const rest = national.slice(code.length).replace(/^0+/, "");
  return hasLength(rest, length) ? `+${code}${rest}` : null;
}

/** The digits for a WhatsApp link, if the saved number has its country code. */
export function whatsappDigits(saved: string): string | null {
  return /^\s*(?:\+|00)/.test(saved) ? fullPhoneDigits(saved) : null;
}
