"use client";

import type { DeliveryStep } from "@/db/schema";
import { MAX_DELIVERY_STEPS } from "../validation";
import { RowButtons, useRows } from "./rows";

/** The steps under "how your order reaches you" on the product page. */
export function StepsEditor({
  initial,
  usual,
  onChange,
}: {
  initial: readonly DeliveryStep[];
  /** Shown when there are no steps here; empty when nothing takes over. */
  usual: readonly DeliveryStep[];
  onChange: () => void;
}) {
  const { rows, add, change, remove, move, clear } = useRows(initial, onChange);

  return (
    <div className="space-y-3">
      <input
        type="hidden"
        name="deliverySteps"
        value={JSON.stringify(
          rows.map(({ title, detail }) => ({ title, detail })),
        )}
      />
      {rows.length === 0 && usual.length > 0 ? (
        <>
          <p className="adm-hint">تظهر الآن خطوات القسم الجاهزة:</p>
          <ol className="list-decimal space-y-1 ps-5 text-sm text-bone/75">
            {usual.map((step) => (
              <li key={step.title}>{step.title}</li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => add(...usual)}
            className="adm-btn"
          >
            تعديل الخطوات لهذا المنتج
          </button>
        </>
      ) : (
        <>
          {rows.length === 0 && (
            <p className="adm-hint">
              لا توجد خطوات، فلا يظهر هذا الجزء للعميل.
            </p>
          )}
          {rows.map((row, index) => (
            <div
              key={row.key}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-bone/10 p-2.5 sm:flex-nowrap sm:border-0 sm:p-0"
            >
              <input
                value={row.title}
                onChange={(event) =>
                  change(row.key, { title: event.target.value })
                }
                aria-label={`عنوان الخطوة ${index + 1}`}
                placeholder={`الخطوة ${index + 1}`}
                maxLength={100}
                className="adm-input sm:!w-1/3"
              />
              <input
                value={row.detail}
                onChange={(event) =>
                  change(row.key, { detail: event.target.value })
                }
                aria-label={`شرح الخطوة ${index + 1}`}
                placeholder="شرح قصير (اختياري)"
                maxLength={300}
                className="adm-input min-w-0 sm:flex-1"
              />
              <RowButtons
                name={`الخطوة ${index + 1}`}
                index={index}
                count={rows.length}
                onMove={move}
                onRemove={() => remove(row.key)}
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {rows.length < MAX_DELIVERY_STEPS && (
              <button
                type="button"
                onClick={() => add({ title: "", detail: "" })}
                className="adm-btn"
              >
                إضافة خطوة
              </button>
            )}
            {usual.length > 0 && (
              <button type="button" onClick={clear} className="adm-btn">
                الرجوع إلى خطوات القسم
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
