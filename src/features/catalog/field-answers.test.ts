import { describe, expect, it } from "vitest";
import { checkAnswers, MAX_LENGTH, type ProductField } from "./field-answers";

function field(overrides: Partial<ProductField> = {}): ProductField {
  return {
    id: "f1",
    label: "الاسم",
    helpText: "",
    type: "short_text",
    required: false,
    options: [],
    ...overrides,
  };
}

/** The accepted value for one field, or undefined when there is none. */
function accepted(overrides: Partial<ProductField>, input: unknown) {
  return checkAnswers([field(overrides)], { f1: input }).answers[0]?.value;
}

function isRejected(overrides: Partial<ProductField>, input: unknown) {
  const { ok, errors } = checkAnswers([field(overrides)], { f1: input });
  return !ok && Boolean(errors.f1);
}

describe("checkAnswers", () => {
  it.each([undefined, null, "", "   ", "\n", "\u200f", 5, ["a"]])(
    "treats %j as missing",
    (input) => {
      expect(isRejected({ required: true }, input)).toBe(true);
      expect(checkAnswers([field()], { f1: input })).toEqual({
        ok: true,
        answers: [],
        errors: {},
      });
    },
  );

  it("keeps the label with the trimmed answer", () => {
    expect(checkAnswers([field()], { f1: "  سارة " }).answers).toEqual([
      { fieldId: "f1", label: "الاسم", value: "سارة" },
    ]);
  });

  it.each(["short_text", "long_text", "number"] as const)(
    "limits the length of %s",
    (type) => {
      const longest = "1".repeat(MAX_LENGTH[type]);
      expect(accepted({ type }, longest)).toBe(longest);
      expect(isRejected({ type }, `${longest}1`)).toBe(true);
    },
  );

  it("counts a line break as one character, like the browser does", () => {
    const lines = "\r\n".repeat(MAX_LENGTH.long_text - 2);
    expect(accepted({ type: "long_text" }, `a${lines}b`)).toHaveLength(
      MAX_LENGTH.long_text,
    );
  });

  it.each([
    ["12", "12"],
    ["2.5", "2.5"],
    ["-3", "-3"],
    ["0501234567", "0501234567"],
    ["٢٠٢٧", "2027"],
    ["٢٫٥", "2.5"],
    ["۱۲", "12"],
    ["\u200f12\u200e", "12"],
  ])("accepts the number %j", (input, expected) => {
    expect(accepted({ type: "number" }, input)).toBe(expected);
  });

  it.each(["abc", "12abc", "1e5", "1,000", ".", "5.", "1 2", "--1", "NaN"])(
    "rejects %j as a number",
    (input) => {
      expect(isRejected({ type: "number" }, input)).toBe(true);
    },
  );

  it("only accepts a choice from the list", () => {
    const select = { type: "select", options: ["عادي", "هدية"] } as const;
    const overrides = { ...select, options: [...select.options] };
    expect(accepted(overrides, "هدية")).toBe("هدية");
    expect(isRejected(overrides, "مجاني")).toBe(true);
  });

  it("only accepts real dates", () => {
    expect(accepted({ type: "date" }, "2028-02-29")).toBe("2028-02-29");
    for (const wrong of ["2027-02-29", "2027-13-01", "01/02/2027", "غدًا"]) {
      expect(isRejected({ type: "date" }, wrong), wrong).toBe(true);
    }
  });

  it("saves a ticked checkbox and insists on a required one", () => {
    expect(accepted({ type: "checkbox" }, "on")).toBe("نعم");
    expect(isRejected({ type: "checkbox" }, "anything")).toBe(true);
    // Browsers leave an unticked checkbox out of the form.
    expect(isRejected({ type: "checkbox", required: true }, undefined)).toBe(
      true,
    );
    expect(accepted({ type: "checkbox" }, undefined)).toBeUndefined();
  });

  it("reports every problem at once and ignores unknown fields", () => {
    const fields = [
      field({ id: "a", required: true }),
      field({ id: "b", type: "number" }),
      field({ id: "c" }),
    ];
    const result = checkAnswers(fields, { b: "x", c: "نعم", other: "x" });
    expect(result.ok).toBe(false);
    expect(Object.keys(result.errors)).toEqual(["a", "b"]);
    expect(result.answers.map((answer) => answer.fieldId)).toEqual(["c"]);
  });
});
