"use client";

import { useId, useRef, useState } from "react";
import { applyFormat, type TextFormat } from "@/features/catalog/rich-text";
import { RichTextView } from "@/features/catalog/rich-text-view";
import { MAX_DESCRIPTION_LENGTH } from "../validation";

const BUTTONS: { format: TextFormat; label: string }[] = [
  { format: "heading", label: "عنوان" },
  { format: "bold", label: "عريض" },
  { format: "bullets", label: "قائمة نقاط" },
  { format: "numbers", label: "قائمة مرقّمة" },
];

/** A text box with formatting buttons and a live view of the result. */
export function DescriptionEditor({
  initial,
  name = "description",
  label = "الوصف",
  placeholder = "ما الذي يحصل عليه العميل؟ وكيف يستخدمه؟",
  maxLength = MAX_DESCRIPTION_LENGTH,
  rows = 10,
  onChange,
}: {
  initial: string;
  name?: string;
  label?: string;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  onChange: () => void;
}) {
  // The formatting works on positions in the box, which only knows "\n".
  const [text, setText] = useState(() => initial.replace(/\r\n?/g, "\n"));
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);

  function format(kind: TextFormat) {
    const element = box.current;
    if (!element) return;
    const result = applyFormat(
      text,
      element.selectionStart,
      element.selectionEnd,
      kind,
    );
    setText(result.text);
    onChange();
    // The new text must be in the box before part of it can be selected.
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(result.start, result.end);
    });
  }

  return (
    <div>
      <label htmlFor={id} className="adm-label">
        {label}
      </label>
      <fieldset className="mb-2 flex flex-wrap gap-1.5">
        <legend className="sr-only">تنسيق النص</legend>
        {BUTTONS.map(({ format: kind, label }) => (
          <button
            key={kind}
            type="button"
            onClick={() => format(kind)}
            className="adm-btn"
          >
            {label}
          </button>
        ))}
      </fieldset>
      <div className="grid gap-3 lg:grid-cols-2">
        <textarea
          ref={box}
          id={id}
          name={name}
          rows={rows}
          maxLength={maxLength}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={placeholder}
          className="adm-input leading-relaxed"
        />
        <section
          aria-label="شكل النص في المتجر"
          className="rounded-lg border border-dashed border-bone/20 p-4"
        >
          <p className="adm-hint mb-3">هكذا يظهر للعميل</p>
          {text.trim() ? (
            <RichTextView text={text} />
          ) : (
            <p className="text-sm text-bone/50">اكتب النص ليظهر هنا.</p>
          )}
        </section>
      </div>
    </div>
  );
}
