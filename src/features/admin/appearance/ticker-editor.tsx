"use client";

import type { Ticker } from "@/features/appearance/settings";
import { Marquee } from "@/features/brand/marquee";
import { CheckboxField, Section, useEditorForm } from "../editor-form";
import { RowButtons, useRows } from "../product-editor/rows";
import { saveTickerAdminAction } from "./actions";
import { EditorLayout } from "./editor-layout";
import { MAX } from "./limits";

export function TickerEditor({ ticker }: { ticker: Ticker }) {
  const form = useEditorForm(saveTickerAdminAction);
  const { rows, add, change, remove, move } = useRows(
    ticker.messages.map((text) => ({ text })),
    form.markDirty,
  );
  const messages = rows.map(({ text }) => text.trim()).filter(Boolean);

  return (
    <EditorLayout form={form}>
      <Section title="الشريط المتحرك" hint="الشريط الملوّن في أعلى كل صفحة.">
        <CheckboxField
          name="enabled"
          label="إظهار الشريط في المتجر"
          defaultChecked={ticker.enabled}
        />
        <input
          type="hidden"
          name="messages"
          value={JSON.stringify(rows.map(({ text }) => ({ text })))}
        />
        <div className="space-y-2">
          {rows.map((row, index) => (
            <div key={row.key} className="flex items-center gap-2">
              <input
                value={row.text}
                onChange={(event) =>
                  change(row.key, { text: event.target.value })
                }
                aria-label={`الجملة ${index + 1}`}
                placeholder={`الجملة ${index + 1}`}
                maxLength={MAX.message}
                className="adm-input min-w-0"
              />
              <RowButtons
                name={`الجملة ${index + 1}`}
                index={index}
                count={rows.length}
                onMove={move}
                onRemove={() => remove(row.key)}
              />
            </div>
          ))}
        </div>
        {rows.length < MAX.messages && (
          <button
            type="button"
            onClick={() => add({ text: "" })}
            className="adm-btn"
          >
            إضافة جملة
          </button>
        )}
      </Section>

      {messages.length > 0 && (
        <section aria-label="معاينة" className="adm-card overflow-hidden">
          <p className="adm-hint px-5 py-3">معاينة قبل الحفظ</p>
          <Marquee messages={messages} />
        </section>
      )}
    </EditorLayout>
  );
}
