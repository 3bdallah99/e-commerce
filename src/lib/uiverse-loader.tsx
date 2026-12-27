/*
 * From Uiverse.io by alexruix - https://uiverse.io/alexruix/tame-fly-42
 * MIT License, Copyright (c) alexruix (Alex Ruiz)
 */

import "./uiverse-loader.css";

export function UiverseLoader({ label = "جارٍ التحميل…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="mx-auto flex min-h-[340px] w-full max-w-7xl flex-col items-center justify-center px-4 pt-24 pb-12"
    >
      {/* Keep LTR coordinate space so ball and steps align identically in RTL pages */}
      <div dir="ltr" className="uiverse-tame-fly-loader" aria-hidden="true" />
      <p className="mt-10 font-display text-lg text-bone/80">{label}</p>
    </div>
  );
}
