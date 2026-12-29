import { describe, expect, it } from "vitest";
import {
  fullPhoneDigits,
  isPhoneCountry,
  OTHER_COUNTRY,
  PHONE_COUNTRIES,
  type PhoneCountryKey,
  phoneCountryFor,
  readPhone,
  whatsappDigits,
} from "./phone";

describe("readPhone", () => {
  it.each([
    ["0512345678", "SA", "+966512345678"],
    ["51 234 5678", "SA", "+966512345678"],
    ["966512345678", "SA", "+966512345678"],
    ["9660512345678", "SA", "+966512345678"],
    ["٠١٠١٢٣٤٥٦٧٨", "EG", "+201012345678"],
    ["201012345678", "EG", "+201012345678"],
    ["(050) 123-4567", "AE", "+971501234567"],
    ["5123 4567", "KW", "+96551234567"],
    ["(201) 555-0123", "US", "+12015550123"],
  ])("reads %s in %s", (typed, country, expected) => {
    expect(readPhone(typed, country)).toBe(expected);
  });

  it("keeps the country code that was typed over the picked country", () => {
    expect(readPhone("+20 010 1234 5678", "SA")).toBe("+201012345678");
    expect(readPhone("00966512345678", "EG")).toBe("+966512345678");
  });

  it("accepts any other country only with its code", () => {
    expect(readPhone("+39 06 1234 5678", OTHER_COUNTRY)).toBe("+390612345678");
    expect(readPhone("3331234567", OTHER_COUNTRY)).toBeNull();
    expect(readPhone("3331234567", undefined)).toBeNull();
    expect(readPhone("3331234567", "toString")).toBeNull();
  });

  it.each([
    ["abc123", "SA"],
    ["51234", "SA"],
    ["05123456789", "SA"],
    ["+96651234", "SA"],
    ["+9665123456789", "SA"],
    ["0512345678 ext 4", "SA"],
    ["", "SA"],
  ])("refuses %s in %s", (typed, country) => {
    expect(readPhone(typed, country)).toBeNull();
  });

  it("reads the example of every country in the list", () => {
    for (const key of Object.keys(PHONE_COUNTRIES)) {
      expect(isPhoneCountry(key)).toBe(true);
      const { code, example } = PHONE_COUNTRIES[key as PhoneCountryKey];
      const full = readPhone(example, key);
      expect(full).toBe(
        `+${code}${example.replace(/\D/g, "").replace(/^0/, "")}`,
      );
      expect(whatsappDigits(full ?? "")).toBe(full?.slice(1));
    }
  });
});

it("starts with the visitor's country, if it is in the list", () => {
  expect(phoneCountryFor("EG")).toBe("EG");
  expect(phoneCountryFor("CA")).toBe("US");
  expect(phoneCountryFor("IT")).toBe(OTHER_COUNTRY);
  expect(phoneCountryFor(null)).toBe("SA");
});

describe("whatsappDigits", () => {
  it("only trusts a number saved with its country code", () => {
    expect(whatsappDigits("+966 55 123 4567")).toBe("966551234567");
    expect(whatsappDigits("00201012345678")).toBe("201012345678");
    // Orders from before the country list may hold a number as typed.
    expect(whatsappDigits("0512345678")).toBeNull();
    expect(whatsappDigits("")).toBeNull();
  });
});

describe("fullPhoneDigits", () => {
  it("drops the extra 0 only where numbers do not have one", () => {
    expect(fullPhoneDigits("+20 010 1234 5678")).toBe("201012345678");
    expect(fullPhoneDigits("+39 06 1234 5678")).toBe("390612345678");
  });
});
