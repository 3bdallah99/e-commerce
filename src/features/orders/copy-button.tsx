"use client";

import { useState } from "react";
import { CheckCircleIcon, LinkCopyIcon } from "@/features/catalog/icons";

export function CopyButton({
  value,
  label = "نسخ",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 text-[11px] font-bold text-tag hover:text-lilac"
    >
      {copied ? (
        <CheckCircleIcon className="h-3.5 w-3.5 text-ok" />
      ) : (
        <LinkCopyIcon className="h-3.5 w-3.5" />
      )}
      <span className={copied ? "text-ok" : ""}>
        {copied ? "تم النسخ" : label}
      </span>
    </button>
  );
}
