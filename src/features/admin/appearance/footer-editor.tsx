"use client";

import { useState } from "react";
import type { CategoryIcon } from "@/db/schema";
import type { Footer, StorePromise } from "@/features/appearance/settings";
import { Slogan } from "@/features/appearance/slogan";
import {
  CATEGORY_ICONS,
  CategoryIcon as CategoryIconView,
} from "@/features/catalog/category-icons";
import {
  CheckboxField,
  Section,
  TextAreaField,
  TextField,
  useEditorForm,
} from "../editor-form";
import { RowButtons, useRows } from "../product-editor/rows";
import { saveFooterAdminAction } from "./actions";
import { EditorLayout } from "./editor-layout";
import { MAX } from "./limits";

function PromiseRows({
  initial,
  onChange,
}: {
  initial: readonly StorePromise[];
  onChange: () => void;
}) {
  const { rows, add, change, remove, move } = useRows(initial, onChange);

  return (
    <div className="space-y-2">
      <input
        type="hidden"
        name="promises"
        value={JSON.stringify(rows.map(({ icon, text }) => ({ icon, text })))}
      />
      {rows.map((row, index) => (
        <div
          key={row.key}
          className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
        >
          <CategoryIconView
            name={row.icon}
            className="h-5 w-5 shrink-0 text-lilac"
          />
          <select
            value={row.icon}
            onChange={(event) =>
              change(row.key, { icon: event.target.value as CategoryIcon })
            }
            aria-label={`أيقونة الوعد ${index + 1}`}
            className="adm-input !w-28 shrink-0"
          >
            {Object.entries(CATEGORY_ICONS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <div className="ms-auto sm:order-last">
            <RowButtons
              name={`الوعد ${index + 1}`}
              index={index}
              count={rows.length}
              onMove={move}
              onRemove={() => remove(row.key)}
            />
          </div>
          <input
            value={row.text}
            onChange={(event) => change(row.key, { text: event.target.value })}
            aria-label={`نص الوعد ${index + 1}`}
            placeholder="دعم على واتساب طوال اليوم"
            maxLength={MAX.promise}
            className="adm-input min-w-0"
          />
        </div>
      ))}
      {rows.length < MAX.promises && (
        <button
          type="button"
          onClick={() => add({ icon: "star", text: "" })}
          className="adm-btn"
        >
          إضافة وعد
        </button>
      )}
    </div>
  );
}

export function FooterEditor({ footer }: { footer: Footer }) {
  const form = useEditorForm(saveFooterAdminAction);
  const [slogan, setSlogan] = useState(footer.slogan);
  const [highlight, setHighlight] = useState(footer.highlight);
  const [latinLine, setLatinLine] = useState(footer.latinLine);

  return (
    <EditorLayout form={form}>
      <Section
        title="الشعار الكبير"
        hint="الشريط الملوّن قبل آخر الصفحة. اترك الشعار فارغاً لإخفائه."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="slogan"
            label="الشعار"
            maxLength={MAX.slogan}
            value={slogan}
            onChange={(event) => setSlogan(event.target.value)}
          />
          <TextField
            name="highlight"
            label="كلمة منه باللون الأصفر (اختيارية)"
            maxLength={MAX.slogan}
            value={highlight}
            onChange={(event) => setHighlight(event.target.value)}
            hint="اكتبها كما هي في الشعار."
          />
        </div>
        <TextField
          name="latinLine"
          label="سطر إنجليزي صغير فوقه (اختياري)"
          ltr
          maxLength={MAX.latinLine}
          value={latinLine}
          onChange={(event) => setLatinLine(event.target.value)}
        />
        {slogan.trim() && (
          <section
            aria-label="معاينة"
            className="torn-bottom space-y-2 rounded-t-lg bg-brand px-5 pt-5 pb-9"
          >
            {latinLine.trim() && (
              <p
                dir="ltr"
                className="font-spray text-[11px] tracking-[0.35em] text-bone/70"
              >
                {latinLine}
              </p>
            )}
            <p className="break-words font-display text-3xl leading-tight text-bone">
              <Slogan slogan={slogan} highlight={highlight.trim()} />
            </p>
          </section>
        )}
      </Section>

      <Section title="النبذة">
        <TextAreaField
          name="about"
          label="كلام قصير عن المتجر"
          maxLength={MAX.about}
          defaultValue={footer.about}
        />
      </Section>

      <Section
        title="الوعود"
        hint="هذه وعود للعملاء، فاكتب ما تلتزم به فعلاً. لإخفائها احذفها كلها."
      >
        <TextField
          name="promisesTitle"
          label="العنوان"
          maxLength={MAX.sectionTitle}
          defaultValue={footer.promisesTitle}
        />
        <PromiseRows initial={footer.promises} onChange={form.markDirty} />
      </Section>

      <Section title="تفاصيل أخرى">
        <CheckboxField
          name="showCurrencies"
          label="إظهار العملات المتاحة"
          defaultChecked={footer.showCurrencies}
        />
        <TextField
          name="closing"
          label="جملة آخر سطر (اختيارية)"
          maxLength={MAX.closing}
          defaultValue={footer.closing}
          hint="سطر الحقوق بجانبها يُكتب وحده باسم متجرك والسنة الحالية."
        />
      </Section>
    </EditorLayout>
  );
}
