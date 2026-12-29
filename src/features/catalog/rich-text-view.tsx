import { BidiText } from "./bidi-text";
import { parseRichText, splitBold } from "./rich-text";

function Line({ text }: { text: string }) {
  return splitBold(text).map((part, index) =>
    part.bold ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: parts of a fixed text have no other identity
      <strong key={index} className="font-bold text-bone">
        <BidiText text={part.text} />
      </strong>
    ) : (
      // biome-ignore lint/suspicious/noArrayIndexKey: same as above
      <BidiText key={index} text={part.text} />
    ),
  );
}

/** A product description with its headings, lists and bold words. */
export function RichTextView({
  text,
  headings: Heading = "h3",
}: {
  text: string;
  headings?: "h2" | "h3";
}) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-bone/75 sm:text-base">
      {parseRichText(text).map((block, index) => {
        // biome-ignore-start lint/suspicious/noArrayIndexKey: blocks of a fixed text have no other identity
        if (block.type === "heading") {
          return (
            <Heading key={index} className="pt-2 text-lg font-bold text-bone">
              <Line text={block.text} />
            </Heading>
          );
        }
        if (block.type === "paragraph") {
          return (
            <p key={index} className="whitespace-pre-line break-words">
              <Line text={block.text} />
            </p>
          );
        }
        const items = block.items.map((item, position) => (
          <li key={position}>
            <Line text={item} />
          </li>
        ));
        return block.ordered ? (
          <ol
            key={index}
            start={block.start}
            className="list-decimal space-y-1 ps-5"
          >
            {items}
          </ol>
        ) : (
          <ul key={index} className="list-disc space-y-1 ps-5">
            {items}
          </ul>
        );
        // biome-ignore-end lint/suspicious/noArrayIndexKey: end of the blocks
      })}
    </div>
  );
}
