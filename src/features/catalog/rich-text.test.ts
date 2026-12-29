import { describe, expect, it } from "vitest";
import {
  applyFormat,
  parseRichText,
  splitBold,
  toPlainText,
} from "./rich-text";

describe("parseRichText", () => {
  it("keeps a plain description as one paragraph", () => {
    expect(parseRichText("شحن فوري — باقة 86 جوهرة.")).toEqual([
      { type: "paragraph", text: "شحن فوري — باقة 86 جوهرة." },
    ]);
  });

  it("reads headings, paragraphs and lists", () => {
    const source =
      "## المزايا\r\n- سريع\r\n- آمن\r\n\r\nسطر\r\nثانٍ\r\n\r\nفقرة";
    expect(parseRichText(source)).toEqual([
      { type: "heading", text: "المزايا" },
      { type: "list", ordered: false, items: ["سريع", "آمن"] },
      { type: "paragraph", text: "سطر\nثانٍ" },
      { type: "paragraph", text: "فقرة" },
    ]);
  });

  it("reads numbered lists with Arabic or Latin digits", () => {
    expect(parseRichText("1. اختر\n٢. ادفع\n3) استلم 5 أكواد")).toEqual([
      {
        type: "list",
        ordered: true,
        start: 1,
        items: ["اختر", "ادفع", "استلم 5 أكواد"],
      },
    ]);
  });

  it("keeps the typed number when a paragraph splits a numbered list", () => {
    expect(parseRichText("1. افتح\nشرح\n٢. أدخل\n3. ادفع")).toEqual([
      { type: "list", ordered: true, start: 1, items: ["افتح"] },
      { type: "paragraph", text: "شرح" },
      { type: "list", ordered: true, start: 2, items: ["أدخل", "ادفع"] },
    ]);
  });

  it("does not take a sentence that starts with a number for a list", () => {
    expect(parseRichText("660 شدة\n2.5 ريال")).toEqual([
      { type: "paragraph", text: "660 شدة\n2.5 ريال" },
    ]);
  });

  it("leaves HTML as text", () => {
    expect(parseRichText("<script>x</script>")).toEqual([
      { type: "paragraph", text: "<script>x</script>" },
    ]);
  });
});

describe("splitBold and toPlainText", () => {
  it("finds bold parts and leaves unfinished marks alone", () => {
    expect(splitBold("شحن **فوري** الآن")).toEqual([
      { text: "شحن ", bold: false },
      { text: "فوري", bold: true },
      { text: " الآن", bold: false },
    ]);
    expect(splitBold("سعر ** خاص")).toEqual([
      { text: "سعر ** خاص", bold: false },
    ]);
  });

  it("drops the marks", () => {
    expect(toPlainText("## مزايا\n- **سريع**\n- آمن\n\nنص")).toBe(
      "مزايا سريع، آمن نص",
    );
  });
});

describe("applyFormat", () => {
  it("makes the selection bold and keeps it selected", () => {
    const result = applyFormat("شحن فوري", 4, 8, "bold");
    expect(result.text).toBe("شحن **فوري**");
    expect(result.text.slice(result.start, result.end)).toBe("فوري");
    expect(applyFormat(result.text, result.start, result.end, "bold")).toEqual(
      result,
    );
  });

  it("makes each selected line bold on its own, after its list mark", () => {
    const text = "- أ\n\n٢. ب ج \n## د";
    const result = applyFormat(text, 0, text.length, "bold");
    expect(result.text).toBe("- **أ**\n\n٢. **ب ج** \n## **د**");
    // Pressing the button again must not pile up marks.
    expect(
      applyFormat(result.text, result.start, result.end, "bold").text,
    ).toBe(result.text);
  });

  it("leaves spaces and earlier marks out of the bold part", () => {
    expect(applyFormat("شحن فوري الآن", 3, 9, "bold").text).toBe(
      "شحن **فوري** الآن",
    );
    expect(applyFormat("أ **ب** ج", 0, 9, "bold").text).toBe("**أ ب ج**");
    expect(applyFormat("1. أ", 1, 4, "bold").text).toBe("1. **أ**");
  });

  it("adds a sample word when nothing is selected", () => {
    const result = applyFormat("شحن ", 4, 4, "bold");
    expect(result.text).toBe("شحن **نص عريض**");
    expect(result.text.slice(result.start, result.end)).toBe("نص عريض");
  });

  it("changes every selected line and replaces an earlier format", () => {
    expect(applyFormat("- أ\n- ب\nج", 1, 5, "numbers").text).toBe(
      "1. أ\n2. ب\nج",
    );
    expect(applyFormat("أ\nب", 2, 2, "heading").text).toBe("أ\n## ب");
  });

  it("selects only the sample word on an empty line", () => {
    const list = applyFormat("", 0, 0, "bullets");
    expect(list.text).toBe("- عنصر");
    expect(list.text.slice(list.start, list.end)).toBe("عنصر");

    const heading = applyFormat("وصف\n\n", 5, 5, "heading");
    expect(heading.text).toBe("وصف\n\n## عنوان");
    expect(heading.text.slice(heading.start, heading.end)).toBe("عنوان");
  });
});
