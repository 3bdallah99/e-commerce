const MESSAGES = [
  "شحن فوري لعملات الألعاب",
  "تأجير حسابات نادرة",
  "مفاتيح ألعاب أصلية",
  "ببجي موبايل • موبايل ليجندز • فورتنايت • بلايستيشن • إكس بوكس",
  "أسعارنا بعملتك",
] as const;

function Group({ hidden }: { hidden?: boolean }) {
  return (
    <ul
      aria-hidden={hidden}
      className="flex shrink-0 items-center gap-6 pe-6 font-display text-[15px] text-bone"
    >
      {MESSAGES.map((message) => (
        <li key={message} className="flex items-center gap-6 whitespace-nowrap">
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
export function Marquee() {
  return (
    <div className="marquee bg-brand py-1.5" role="presentation">
      <div className="marquee-track">
        <Group />
        <Group hidden />
      </div>
    </div>
  );
}
