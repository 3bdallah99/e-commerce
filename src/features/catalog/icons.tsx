import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function StoreEmblemIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" {...props}>
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="10"
        className="fill-blue-600"
      />
      <rect
        x="2.5"
        y="2.5"
        width="31"
        height="31"
        rx="9.5"
        className="stroke-white/25"
      />
      <path
        d="M11.5 14.5C12.2 12.8 13.8 11.8 15.6 11.8H20.4C22.2 11.8 23.8 12.8 24.5 14.5L26 18.4C26.7 20.3 25.3 22.4 23.2 22.4C22.1 22.4 21.1 21.8 20.5 20.8L19.7 19.5H16.3L15.5 20.8C14.9 21.8 13.9 22.4 12.8 22.4C10.7 22.4 9.3 20.3 10 18.4L11.5 14.5Z"
        className="fill-white"
      />
      <circle cx="14.6" cy="16.2" r="1.2" className="fill-blue-600" />
      <circle cx="21.4" cy="16.2" r="1.2" className="fill-blue-600" />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path
        d="M20 20L16.35 16.35"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowForwardIcon({ className = "", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`rtl:-scale-x-100 ${className}`}
      {...props}
    >
      <path
        d="M5 12H19M19 12L13 6M19 12L13 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowBackIcon({ className = "", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`rtl:-scale-x-100 ${className}`}
      {...props}
    >
      <path
        d="M19 12H5M5 12L11 6M5 12L11 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronForwardIcon({ className = "", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={`rtl:-scale-x-100 ${className}`}
      {...props}
    >
      <path
        d="M7.5 4.5L13 10L7.5 15.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BoltIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M13 2L4 14H12L11 22L20 10H12L13 2Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShieldCheckIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12 3L19 6V11.5C19 16.3 15.9 20.3 12 21.5C8.1 20.3 5 16.3 5 11.5V6L12 3Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9 12.2L11.1 14.3L15.2 10.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GlobeCurrencyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M3.5 12H20.5M12 3C14.4 5.4 15.7 8.6 15.7 12C15.7 15.4 14.4 18.6 12 21C9.6 18.6 8.3 15.4 8.3 12C8.3 8.6 9.6 5.4 12 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function ClockTimerIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 7.5V12L15 14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GamepadIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M6.5 8H17.5C19.6 8 21.2 9.8 20.9 11.9L20.3 16.3C20 18.1 18.2 19.2 16.5 18.4L14.2 17.2H9.8L7.5 18.4C5.8 19.2 4 18.1 3.7 16.3L3.1 11.9C2.8 9.8 4.4 8 6.5 8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8 11.5V14.5M6.5 13H9.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="15.5" cy="12" r="1" fill="currentColor" />
      <circle cx="17.5" cy="14" r="1" fill="currentColor" />
    </svg>
  );
}

export function LinkCopyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10 13A5 5 0 0 0 17.07 13L19.9 10.17A5 5 0 0 0 12.83 3.1L11.2 4.72"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M14 11A5 5 0 0 0 6.93 11L4.1 13.83A5 5 0 0 0 11.17 20.9L12.8 19.28"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M8.5 12.3L10.8 14.6L15.6 9.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
