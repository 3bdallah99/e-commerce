"use client";

import { useRef, useState } from "react";
import type { ProductField } from "@/features/catalog/field-answers";
import { TrashIcon } from "@/features/catalog/icons";
import { MAX_PRODUCT_FIELDS } from "./validation";

const TYPE_LABELS: Record<ProductField["type"], string> = {
  short_text: "نص قصير",
  long_text: "نص طويل",
  number: "رقم",
  select: "اختيار من قائمة",
};

export type DraftField = {
  id: string | null;
  label: string;
  type: ProductField["type"];
  required: boolean;
  options: readonly string[];
};

type Row = Omit<DraftField, "options"> & { key: number; optionsText: string };

/** Lets the admin choose what customers fill in when ordering this product. */
export function ProductFieldsEditor({
  prefix,
  initialFields,
}: {
  prefix: string;
  initialFields: readonly DraftField[];
}) {
  const nextKey = useRef(initialFields.length);
  const [rows, setRows] = useState<Row[]>(() =>
    initialFields.map(({ options, ...field }, key) => ({
      ...field,
      key,
      optionsText: options.join("\n"),
    })),
  );

  function change(key: number, changes: Partial<Row>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...changes } : row)),
    );
  }

  function add() {
    const key = nextKey.current++;
    setRows((current) => [
      ...current,
      {
        key,
        id: null,
        label: "",
        type: "short_text",
        required: true,
        optionsText: "",
      },
    ]);
  }

  const submitted = rows.map(({ id, label, type, required, optionsText }) => ({
    id,
    label,
    type,
    required,
    options: type === "select" ? optionsText.split("\n") : [],
  }));

  return (
    <fieldset className="space-y-3 rounded-xl border-2 border-dashed border-bone/20 p-4">
      <legend className="px-2 text-xs font-bold text-tag">
        بيانات يكتبها العميل عند الطلب
      </legend>
      <input type="hidden" name="fields" value={JSON.stringify(submitted)} />

      {rows.length === 0 && (
        <p className="text-xs text-bone/60">
          لا يطلب هذا المنتج أي بيانات من العميل.
        </p>
      )}

      {rows.map((row, index) => {
        const id = `${prefix}-field-${row.key}`;
        return (
          <div
            key={row.key}
            className="space-y-2.5 rounded-lg border border-bone/15 bg-ink p-3"
          >
            <div className="grid gap-2.5 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1">
                <label
                  htmlFor={`${id}-label`}
                  className="block text-xs font-bold text-bone/85"
                >
                  السؤال {index + 1}
                </label>
                <input
                  id={`${id}-label`}
                  type="text"
                  value={row.label}
                  onChange={(e) => change(row.key, { label: e.target.value })}
                  placeholder="مثال: معرّف اللاعب (Player ID)"
                  className="field min-h-11 w-full px-3.5 py-2 text-base sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor={`${id}-type`}
                  className="block text-xs font-bold text-bone/85"
                >
                  نوع الإجابة
                </label>
                <select
                  id={`${id}-type`}
                  value={row.type}
                  onChange={(e) =>
                    change(row.key, { type: e.target.value as Row["type"] })
                  }
                  className="field min-h-11 w-full px-3.5 py-2 text-base sm:text-sm"
                >
                  {Object.entries(TYPE_LABELS).map(([type, label]) => (
                    <option key={type} value={type}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {row.type === "select" && (
              <div className="space-y-1">
                <label
                  htmlFor={`${id}-options`}
                  className="block text-xs font-bold text-bone/85"
                >
                  الاختيارات (اختيار واحد في كل سطر)
                </label>
                <textarea
                  id={`${id}-options`}
                  rows={3}
                  value={row.optionsText}
                  onChange={(e) =>
                    change(row.key, { optionsText: e.target.value })
                  }
                  className="field w-full px-3.5 py-2 text-base sm:text-sm"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-bone">
                <input
                  type="checkbox"
                  checked={row.required}
                  onChange={(e) =>
                    change(row.key, { required: e.target.checked })
                  }
                  className="h-4 w-4 accent-brand"
                />
                <span>إجابة مطلوبة</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setRows((current) => current.filter((r) => r.key !== row.key))
                }
                className="btn-ghost min-h-9 px-3 py-1 text-xs hover:border-hot hover:text-hot"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                <span>حذف السؤال</span>
              </button>
            </div>
          </div>
        );
      })}

      {rows.length < MAX_PRODUCT_FIELDS && (
        <button
          type="button"
          onClick={add}
          className="btn-ghost min-h-10 px-4 py-1.5 text-sm"
        >
          + إضافة سؤال
        </button>
      )}
    </fieldset>
  );
}
