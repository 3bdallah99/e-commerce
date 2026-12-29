/** Roughly how wide a message is on screen, in letters, with its star. */
const letters = (messages: readonly string[]) =>
  messages.reduce((total, message) => total + message.length + 6, 0);

/** One group must be wider than a large screen, or the strip shows a gap. */
const MIN_LETTERS = 400;
/** Longer strips take longer to pass, so they all move at one speed. */
const LETTERS_PER_SECOND = 4.25;

function Group({
  messages,
  hidden,
}: {
  messages: readonly string[];
  hidden?: boolean;
}) {
  return (
    <ul
      aria-hidden={hidden}
      className="flex shrink-0 items-center gap-6 pe-6 font-display text-[15px] text-bone"
    >
      {messages.map((message, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the same message may come twice
        <li key={index} className="flex items-center gap-6 whitespace-nowrap">
          <span>{message}</span>
          <span aria-hidden="true" className="text-tag">
            ✦
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Scrolling street-banner strip. Stops moving for people who prefer reduced motion. */
export function Marquee({ messages }: { messages: readonly string[] }) {
  if (messages.length === 0) return null;
  const copies = Math.ceil(MIN_LETTERS / letters(messages));
  const filler = Array.from({ length: copies - 1 }, () => messages).flat();
  const seconds = Math.round((letters(messages) * copies) / LETTERS_PER_SECOND);

  return (
    <div className="marquee bg-brand py-1.5">
      <div
        className="marquee-track"
        style={{ animationDuration: `${seconds}s` }}
      >
        {/* The two halves are the same, so the loop has no visible end. */}
        <Group messages={messages} />
        {filler.length > 0 && <Group messages={filler} hidden />}
        <Group messages={messages} hidden />
        {filler.length > 0 && <Group messages={filler} hidden />}
      </div>
    </div>
  );
}
