import { Fragment } from "react";

/** Matches Latin game names, codes, and platform tags (e.g. "V-Bucks", "PS5 / PC", "Cyberpunk 2077"). */
const LATIN_RUN = /([A-Za-z][A-Za-z0-9+/:.-]*(?:\s+[A-Za-z0-9+/:.-]+)*)/g;

/**
 * Wraps English game titles and platform codes inside Arabic text with dir="ltr"
 * so bidirectional punctuation and numbers never scramble.
 */
export function BidiText({ text }: { text: string }) {
  const parts = text.split(LATIN_RUN);
  if (parts.length <= 1) return <>{text}</>;

  let offset = 0;
  return (
    <>
      {parts.map((part) => {
        const key = `${offset}-${part}`;
        offset += part.length;
        if (!part) return null;
        if (/^[A-Za-z]/.test(part)) {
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
