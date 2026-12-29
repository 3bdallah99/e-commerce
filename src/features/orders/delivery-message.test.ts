import { describe, expect, it } from "vitest";
import {
  type AutoValues,
  answersText,
  appendMessage,
  fillMessage,
  findBlanks,
  findManualBlanks,
  hasStrayBrace,
  splitNote,
} from "./delivery-message";

const auto: AutoValues = {
  "اسم العميل": "أحمد",
  "رقم الطلب": "PV-20261229-A1B2C3",
  "اسم المنتج": "بطاقة Xbox",
  "بيانات العميل": "",
};

describe("fillMessage", () => {
  it("fills in what the store knows and leaves the rest for the admin", () => {
    const text = fillMessage(
      "مرحباً {اسم العميل}،\nهذا كود {اسم المنتج}.\nالكود: {الكود}",
      auto,
    );
    expect(text).toBe("مرحباً أحمد،\nهذا كود بطاقة Xbox.\nالكود: {الكود}");
    expect(findBlanks(text)).toEqual(["الكود"]);
  });

  it("puts a code in exactly as it was typed", () => {
    // "$&" and "$1" mean something special to String.replace.
    for (const code of ["A$&B", "$1-$$", "{x}", "a{b}c"]) {
      const text = fillMessage("الكود: {الكود}", { الكود: code });
      expect(text).toBe(`الكود: ${code}`);
      expect(findBlanks(text)).toEqual([]);
    }
  });

  it("does not look for names inside a value", () => {
    expect(
      fillMessage("{اسم العميل}: {الكود}", {
        "اسم العميل": "{الكود}",
        الكود: "AB12",
      }),
    ).toBe("{الكود}: AB12");
  });

  it("drops a line that only held an empty value, and keeps blank lines", () => {
    expect(fillMessage("أولاً\n{بيانات العميل}\n\nثانياً", auto)).toBe(
      "أولاً\n\nثانياً",
    );
    expect(fillMessage("بيانات: {بيانات العميل}", auto)).toBe("بيانات:");
  });

  it("allows spaces and marks inside a name", () => {
    expect(fillMessage("{ اسم العميل }", auto)).toBe("أحمد");
    expect(findBlanks("{رمز التحقّق} ثم {رمز التحقّق}")).toEqual(["رمز التحقّق"]);
  });
});

describe("names in a message", () => {
  it("lists what the admin has to type", () => {
    expect(
      findManualBlanks("{اسم العميل} {كلمة المرور} {بريد الحساب}"),
    ).toEqual(["كلمة المرور", "بريد الحساب"]);
  });

  it("finds braces that would never be filled in", () => {
    expect(hasStrayBrace("الكود: {الكود}")).toBe(false);
    for (const body of ["{code}", "{الكود", "الكود}", "{}", "{كود 1}"]) {
      expect(hasStrayBrace(body)).toBe(true);
    }
  });
});

describe("appendMessage", () => {
  it("keeps what is written and greets the customer once", () => {
    expect(appendMessage("  ", "مرحباً،\nأولاً")).toBe("مرحباً،\nأولاً");
    expect(appendMessage("مرحباً،\nأولاً\n", "مرحباً،\nثانياً")).toBe(
      "مرحباً،\nأولاً\n\nثانياً",
    );
    expect(appendMessage("أولاً", "مرحباً،\nثانياً")).toBe(
      "أولاً\n\nمرحباً،\nثانياً",
    );
  });

  it("never drops a message of one line", () => {
    expect(appendMessage("الكود: A", "الكود: A")).toBe("الكود: A\n\nالكود: A");
  });
});

describe("splitNote", () => {
  it("offers codes, emails and passwords for copying", () => {
    const lines = splitNote(
      "هذا الكود.\nالكود: AB12-CD34\nكلمة المرور:  9x!@ k:d \nملاحظة: لا تشاركه",
    );
    expect(lines.map((line) => line.copy)).toEqual([
      undefined,
      { label: "الكود", value: "AB12-CD34" },
      { label: "كلمة المرور", value: "9x!@ k:d" },
      undefined,
    ]);
  });

  it("does not cut a link or a time in two", () => {
    expect(splitNote("https://example.com/a")[0].copy).toBeUndefined();
    expect(splitNote("الساعة 10:30")[0].copy).toBeUndefined();
  });
});

it("writes the customer's answers one on each line", () => {
  expect(
    answersText([
      { label: "معرّف اللاعب", value: "5123" },
      { label: "السيرفر", value: "أوروبا" },
    ]),
  ).toBe("معرّف اللاعب: 5123\nالسيرفر: أوروبا");
});
