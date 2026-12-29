"use client";

import type { ProductSpec } from "@/db/schema";
import { MAX_SPECS } from "../validation";
import { RowButtons, useRows } from "./rows";

/** Facts customers read, with names and values the admin makes up. */
export function SpecsEditor({
  initial,
  onChange,
}: {
  initial: readonly ProductSpec[];
  onChange: () => void;
}) {
  const { rows, add, change, remove, move } = useRows(initial, onChange);

  return (
    <div className="space-y-3">
      <input
        type="hidden"
        name="specs"
        value={JSON.stringify(
          rows.map(({ label, value }) => ({ label, value })),
        )}
      />
      {rows.map((row, index) => (
        <div
          key={row.key}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-bone/10 p-2.5 sm:flex-nowrap sm:border-0 sm:p-0"
        >
          <input
            value={row.label}
            onChange={(event) => change(row.key, { label: event.target.value })}
            aria-label={`اسم المعلومة ${index + 1}`}
            placeholder="المنطقة"
            maxLength={100}
            className="adm-input sm:!w-1/3"
          />
          <input
            value={row.value}
            onChange={(event) => change(row.key, { value: event.target.value })}
            aria-label={`قيمة المعلومة ${index + 1}`}
            placeholder="السعودية"
            maxLength={300}
            dir="auto"
            className="adm-input min-w-0 sm:flex-1"
          />
          <RowButtons
            name={`المعلومة ${index + 1}`}
            index={index}
            count={rows.length}
            onMove={move}
            onRemove={() => remove(row.key)}
          />
        </div>
      ))}
      {rows.length < MAX_SPECS && (
        <button
          type="button"
          onClick={() => add({ label: "", value: "" })}
          className="adm-btn"
        >
          إضافة معلومة
        </button>
      )}
    </div>
  );
}
