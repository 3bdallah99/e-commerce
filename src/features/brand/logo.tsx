import type { SVGProps } from "react";
import type { Identity } from "@/features/appearance/settings";

type MarkProps = SVGProps<SVGSVGElement>;

/**
 * The store's own mark, for a store without an uploaded logo: a chipped ticket
 * with a bone-white V and a yellow hard shadow. Keep the same shapes as
 * features/brand/mark-svg.ts.
 */
export function BrandMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 68 68" fill="none" aria-hidden="true" {...props}>
      <polygon
        points="7,7 55,7 67,19 67,67 19,67 7,55"
        className="fill-tag stroke-none"
      />
      <polygon
        points="2,2 50,2 62,14 62,62 14,62 2,50"
        className="fill-brand stroke-bone"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polygon
        points="13,15 25,15 32,33 39,15 51,15 36,48 28,48"
        className="fill-bone stroke-none"
      />
    </svg>
  );
}

/** The uploaded logo, or the store's own mark when there is none. */
export function StoreMark({
  logoUrl,
  className = "",
}: {
  logoUrl: string | null;
  className?: string;
}) {
  if (!logoUrl) return <BrandMark className={`aspect-square ${className}`} />;
  return (
    // biome-ignore lint/performance/noImgElement: already resized on upload
    <img
      src={logoUrl}
      alt=""
      className={`w-auto object-contain ${className}`}
    />
  );
}

/** The last word of a longer name stands out. */
function splitName(name: string) {
  const space = name.lastIndexOf(" ");
  return space === -1
    ? { start: name, end: "" }
    : { start: name.slice(0, space), end: name.slice(space + 1) };
}

export function BrandLogo({
  identity,
}: {
  identity: Pick<Identity, "name" | "latinName" | "logoUrl" | "showName">;
}) {
  const { name, latinName, logoUrl, showName } = identity;
  const { start, end } = splitName(name);

  return (
    <span className="inline-flex max-w-full items-center gap-2.5">
      <StoreMark
        logoUrl={logoUrl}
        className={`h-10 shrink-0 drop-shadow-[2px_2px_0_rgba(0,0,0,0.6)] transition-transform duration-200 group-hover:-rotate-6 sm:h-11 ${
          showName ? "max-w-14 sm:max-w-28" : "max-w-36 sm:max-w-44"
        }`}
      />
      {showName ? (
        <span className="flex min-w-0 flex-col leading-none">
          <span
            className={`font-display leading-[1.15] text-bone sm:text-[30px] ${
              // The header of a phone has room for one short line only.
              name.length > 12
                ? "line-clamp-2 text-base sm:line-clamp-1"
                : "truncate text-[26px]"
            }`}
          >
            {start} {end && <span className="text-lilac">{end}</span>}
          </span>
          {latinName && (
            <span
              dir="ltr"
              className="font-spray mt-1 hidden text-[10px] tracking-[0.32em] text-bone/55 sm:block"
            >
              {latinName}
            </span>
          )}
        </span>
      ) : (
        <span className="sr-only">{name}</span>
      )}
    </span>
  );
}
