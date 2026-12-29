"use client";

import { useId } from "react";
import type { ProductField } from "@/features/catalog/field-answers";
import { MAX_PRODUCT_FIELDS } from "../validation";
import { RowButtons, useRows } from "./rows";

const TYPE_LABELS: Record<ProductField["type"], string> = {
  short_text: "نص قصير",
  long_text: "نص طويل",
  number: "رقم",
  select: "اختيار من قائمة",
  date: "تاريخ",
  checkbox: "مربع موافقة",
};

export type DraftField = Omit<ProductField, "id"> & { id: string | null };

/** What customers fill in when ordering this product. */
export function FieldsEditor({
  initial,
  onChange,
}: {
  initial: readonly DraftField[];
  onChange: () => void;
}) {
  const prefix = useId();
  const { rows, add, change, remove, move } = useRows(
    initial.map(({ options, ...field }) => ({
      ...field,
      optionsText: options.join("\n"),
    })),
    onChange,
  );

  const submitted = rows.map(({ key: _, optionsText, ...field }) => ({
    ...field,
    options: field.type === "select" ? optionsText.split("\n") : [],
  }));

  return (
    <div className="space-y-3">
      <input type="hidden" name="fields" value={JSON.stringify(submitted)} />
      {rows.map((row, index) => {
        const id = `${prefix}-${row.key}`;
        return (
          <fieldset
            key={row.key}
            className="space-y-3 rounded-lg border border-bone/15 bg-ink/50 p-4"
          >
            <legend className="sr-only">الحقل {index + 1}</legend>
            <div className="flex items-center justify-between">
              <span aria-hidden="true" className="text-sm font-bold">
                الحقل {index + 1}
              </span>
              <RowButtons
                name={`الحقل ${index + 1}`}
                index={index}
                count={rows.length}
                onMove={move}
                onRemove={() => remove(row.key)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
              <div>
                <label htmlFor={`${id}-label`} className="adm-label">
                  {row.type === "checkbox" ? "نص الموافقة" : "اسم الحقل"}
                </label>
                <input
                  id={`${id}-label`}
                  value={row.label}
                  onChange={(event) =>
                    change(row.key, { label: event.target.value })
                  }
                  placeholder={
                    row.type === "checkbox"
                      ? "أؤكد أن المعرّف صحيح"
                      : "معرّف اللاعب (Player ID)"
                  }
                  maxLength={100}
                  className="adm-input"
                />
              </div>
              <div>
                <label htmlFor={`${id}-type`} className="adm-label">
                  النوع
                </label>
                <select
                  id={`${id}-type`}
                  value={row.type}
                  onChange={(event) =>
                    change(row.key, {
                      type: event.target.value as ProductField["type"],
                    })
                  }
                  className="adm-input"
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
              <div>
                <label htmlFor={`${id}-options`} className="adm-label">
                  الاختيارات، كل اختيار في سطر
                </label>
                <textarea
                  id={`${id}-options`}
                  rows={3}
                  value={row.optionsText}
                  onChange={(event) =>
                    change(row.key, { optionsText: event.target.value })
                  }
                  className="adm-input"
                />
              </div>
            )}
            <div>
              <label htmlFor={`${id}-help`} className="adm-label">
                نص مساعدة تحت الحقل (اختياري)
              </label>
              <input
                id={`${id}-help`}
                value={row.helpText}
                onChange={(event) =>
                  change(row.key, { helpText: event.target.value })
                }
                placeholder="تجده في صفحة ملفك داخل اللعبة"
                maxLength={300}
                className="adm-input"
              />
            </div>
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={row.required}
                onChange={(event) =>
                  change(row.key, { required: event.target.checked })
                }
                className="h-4 w-4 accent-brand"
              />
              <span>إجباري، ولا يكتمل الطلب بدونه</span>
            </label>
          </fieldset>
        );
      })}
      {rows.length < MAX_PRODUCT_FIELDS && (
        <button
          type="button"
          onClick={() =>
            add({
              id: null,
              label: "",
              helpText: "",
              type: "short_text",
              required: true,
              optionsText: "",
            })
          }
          className="adm-btn"
        >
          إضافة حقل
        </button>
      )}
    </div>
  );
}
