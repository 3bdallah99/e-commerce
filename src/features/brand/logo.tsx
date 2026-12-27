import type { SVGProps } from "react";

type MarkProps = SVGProps<SVGSVGElement>;

/**
 * PlayVault mark: a chipped purple ticket with a bone-white V (for Vault) and a
 * yellow hard shadow. Keep the same shapes as src/app/icon.svg.
 */
export function BrandMark(props: MarkProps) {
  return (
    <svg viewBox="0 0 68 68" fill="none" aria-hidden="true" {...props}>
      <polygon points="7,7 55,7 67,19 67,67 19,67 7,55" fill="#ffd23f" />
      <polygon
        points="2,2 50,2 62,14 62,62 14,62 2,50"
        fill="#6d2fe0"
        stroke="#f4eee1"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polygon
        points="13,15 25,15 32,33 39,15 51,15 36,48 28,48"
        fill="#f4eee1"
      />
    </svg>
  );
}

export function BrandLogo({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark className="h-10 w-10 shrink-0 drop-shadow-[2px_2px_0_rgba(0,0,0,0.6)] transition-transform duration-200 group-hover:-rotate-6 sm:h-11 sm:w-11" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[26px] text-bone sm:text-[30px]">
          بلاي <span className="text-lilac">فولت</span>
        </span>
        {!compact && (
          <span
            dir="ltr"
            className="font-spray mt-1 hidden text-[10px] tracking-[0.32em] text-bone/55 sm:block"
          >
            PLAYVAULT
          </span>
        )}
      </span>
    </span>
  );
}
