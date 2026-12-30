import type { ReactNode } from "react";

/** Accessible status wrapper for layout-matched loading skeletons. */
export function SkeletonContainer({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={className}
    >
      {children}
    </div>
  );
}

/** Decorative shimmer block styled by the theme-aware `.skeleton` utility. */
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton ${className}`.trim()} />;
}
