"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

/** A submit button that asks once more before it does something. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
}: {
  label: string;
  question: string;
  confirmLabel: string;
}) {
  const [asking, setAsking] = useState(false);
  const { pending } = useFormStatus();

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="adm-btn-danger"
      >
        {label}
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span role="alert" className="text-sm">
        {question}
      </span>
      <button type="submit" disabled={pending} className="adm-btn-danger">
        {pending ? "جارٍ التنفيذ…" : confirmLabel}
      </button>
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="adm-btn"
      >
        تراجع
      </button>
    </div>
  );
}
