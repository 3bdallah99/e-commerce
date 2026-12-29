import { BidiText } from "@/features/catalog/bidi-text";
import { CopyButton } from "./copy-button";
import { splitNote } from "./delivery-message";

/** The admin's message, with a copy button next to each code or password. */
export function DeliveryNote({ note }: { note: string }) {
  return (
    <div className="space-y-1.5 break-words rounded-xl border-2 border-bone/20 bg-ink p-4 text-sm leading-relaxed text-bone">
      {splitNote(note).map((line, index) =>
        line.copy ? (
          <p
            // biome-ignore lint/suspicious/noArrayIndexKey: lines of a fixed text have no other identity
            key={index}
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1"
          >
            <span className="text-bone/70">
              <BidiText text={line.copy.label} />:
            </span>
            {/* Exactly as written: a code must not be turned around. */}
            <bdi dir="ltr" className="min-w-0 break-all font-bold text-ok">
              {line.copy.value}
            </bdi>
            <CopyButton value={line.copy.value} />
          </p>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: same as above
          <p key={index} className="min-h-3">
            <BidiText text={line.text} />
          </p>
        ),
      )}
    </div>
  );
}
