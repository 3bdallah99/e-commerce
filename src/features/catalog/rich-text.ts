import { toLatinDigits } from "@/lib/arabic";

/**
 * The simple formatting an admin can use in a product description:
 * `## heading`, `- item`, `1. item` and `**bold**`. It is stored as plain text
 * and never as HTML, so a description cannot run code in a customer's browser.
 */
export type RichTextBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | {
      type: "list";
      ordered: boolean;
      /** The number typed on the first item of a numbered list. */
      start?: number;
      items: string[];
    };

const HEADING = /^#{1,6}\s+(.+)$/;
const BULLET = /^[-*•]\s+(.+)$/;
const NUMBERED = /^(\d{1,3})[.)-]\s+(.+)$/;
const LINE_MARK = /^[\s\p{Cf}]*(?:(?:#{1,6}|[-*•]|[\d٠-٩۰-۹]{1,3}[.)-])\s+)?/u;

function listItem(line: string) {
  const bullet = BULLET.exec(line);
  if (bullet) return { ordered: false, text: bullet[1] };
  const numbered = NUMBERED.exec(toLatinDigits(line));
  if (!numbered) return null;
  return {
    ordered: true,
    start: Number(numbered[1]),
    text: line.replace(/^\P{L}*?[.)-]\s+/u, ""),
  };
}

export function parseRichText(source: string): RichTextBlock[] {
  const blocks: RichTextBlock[] = [];
  let afterBlank = true;

  for (const rawLine of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      afterBlank = true;
      continue;
    }

    const heading = HEADING.exec(line);
    const item = heading ? null : listItem(line);
    const last = blocks.at(-1);

    if (heading) {
      blocks.push({ type: "heading", text: heading[1] });
    } else if (item) {
      if (last?.type === "list" && last.ordered === item.ordered) {
        last.items.push(item.text);
      } else {
        blocks.push({
          type: "list",
          ordered: item.ordered,
          start: item.start,
          items: [item.text],
        });
      }
    } else if (last?.type === "paragraph" && !afterBlank) {
      last.text += `\n${line}`;
    } else {
      blocks.push({ type: "paragraph", text: line });
    }
    afterBlank = false;
  }
  return blocks;
}

/** Splits a line into normal and bold parts. */
export function splitBold(text: string): { text: string; bold: boolean }[] {
  return text
    .split(/\*\*(?=\S)(.+?)\*\*/g)
    .map((part, index) => ({ text: part, bold: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}

/** The words alone, for places such as search results and the home page. */
export function toPlainText(source: string): string {
  return parseRichText(source)
    .map((block) =>
      block.type === "list" ? block.items.join("، ") : block.text,
    )
    .map((text) =>
      splitBold(text)
        .map((part) => part.text)
        .join(""),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export type TextFormat = "bold" | "heading" | "bullets" | "numbers";

/**
 * Makes the selected words bold. The marks only work inside one line and next
 * to a word, so every line gets its own pair, after its heading or list mark.
 */
function applyBold(text: string, start: number, end: number) {
  if (text.slice(start, end).trim() === "") {
    const sample = "نص عريض";
    return {
      text: `${text.slice(0, end)}**${sample}**${text.slice(end)}`,
      start: end + 2,
      end: end + 2 + sample.length,
    };
  }

  let result = "";
  let lineStart = 0;
  const bold: { start: number; end: number }[] = [];
  for (const line of text.split("\n")) {
    if (lineStart > 0) result += "\n";
    const mark = LINE_MARK.exec(line)?.[0].length ?? 0;
    const from = Math.max(start - lineStart, mark);
    const to = Math.min(end - lineStart, line.length);
    const selected = from < to ? line.slice(from, to) : "";
    const words = selected.trim().replaceAll("**", "");
    if (words.trim() === "") {
      result += line;
    } else {
      let wordsFrom = from + selected.length - selected.trimStart().length;
      let wordsTo = wordsFrom + selected.trim().length;
      // Words that are already bold keep their one pair of marks.
      if (
        line.slice(0, wordsFrom).endsWith("**") &&
        line.startsWith("**", wordsTo)
      ) {
        wordsFrom -= 2;
        wordsTo += 2;
      }
      result += line.slice(0, wordsFrom);
      bold.push({
        start: result.length,
        end: result.length + words.length + 4,
      });
      result += `**${words}**${line.slice(wordsTo)}`;
    }
    lineStart += line.length + 1;
  }
  if (bold.length === 0) return { text, start, end };

  // One bold part stays selected without its marks, ready to type over.
  const inside = bold.length === 1 ? 2 : 0;
  return {
    text: result,
    start: bold[0].start + inside,
    end: bold[bold.length - 1].end - inside,
  };
}

/** Applies a toolbar button to the selected part of a description. */
export function applyFormat(
  text: string,
  start: number,
  end: number,
  format: TextFormat,
): { text: string; start: number; end: number } {
  if (format === "bold") return applyBold(text, start, end);

  // The other formats belong to whole lines.
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const next = text.indexOf("\n", end);
  const to = next === -1 ? text.length : next;
  const placeholder = format === "heading" ? "عنوان" : "عنصر";
  const lines = text
    .slice(from, to)
    .split("\n")
    .map((line, index) => {
      const words =
        line.trim().replace(/^(?:#{1,6}|[-*•]|\d{1,3}[.)-])\s+/, "") ||
        placeholder;
      if (format === "heading") return `## ${words}`;
      return format === "bullets" ? `- ${words}` : `${index + 1}. ${words}`;
    })
    .join("\n");
  // On an empty line only the sample word is selected, so typing replaces it
  // and keeps the mark that makes the line a heading or a list item.
  const wasEmpty = text.slice(from, to).trim() === "";
  const linesEnd = from + lines.length;
  return {
    text: text.slice(0, from) + lines + text.slice(to),
    start: wasEmpty ? linesEnd - placeholder.length : from,
    end: linesEnd,
  };
}
