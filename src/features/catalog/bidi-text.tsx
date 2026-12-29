import { Fragment } from "react";

/**
 * Matches Latin game names, codes, and platform tags (e.g. "V-Bucks",
 * "PS5 / PC", "Cyberpunk 2077"), and long numbers written in groups, such as
 * a phone or a bank account. Arabic text would show those groups backwards.
 * A date is a run of its own, so the time after it stays whole, and an amount
 * with a decimal point is left alone.
 * A full stop or colon at the end belongs to the Arabic sentence.
 */
const LTR_RUN =
  /([A-Za-z][A-Za-z0-9+/:.-]*(?:\s+[A-Za-z0-9+/:.-]+)*(?<![.:])|(?<!\d[:.,-]?)(?:(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?![\d-])|\+?\d(?:[ -]?\d){7,}(?!\d|[:.,]\d)))/g;

/** Splits a text so that every second part has to read left to right. */
export function splitDirections(text: string): string[] {
  return text.split(LTR_RUN);
}

/**
 * Wraps English game titles and platform codes inside Arabic text with dir="ltr"
 * so bidirectional punctuation and numbers never scramble.
 */
export function BidiText({ text }: { text: string }) {
  const parts = splitDirections(text);
  if (parts.length <= 1) return <>{text}</>;

  let offset = 0;
  return (
    <>
      {parts.map((part, index) => {
        const key = `${offset}-${part}`;
        offset += part.length;
        if (!part) return null;
        if (index % 2 === 1) {
          return (
            <span key={key} dir="ltr" className="inline-block">
              {part}
            </span>
          );
        }
        return <Fragment key={key}>{part}</Fragment>;
      })}
    </>
  );
}
