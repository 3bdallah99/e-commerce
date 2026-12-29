"use client";

import type {
  CheckoutSettings,
  PhoneRule,
} from "@/features/appearance/settings";
import { EditorLayout } from "../appearance/editor-layout";
import { CheckboxField, Section, useEditorForm } from "../editor-form";
import { FieldsEditor } from "../product-editor/fields-editor";
import { saveCheckoutSettingsAdminAction } from "./actions";

const PHONE_CHOICES: Record<PhoneRule, { label: string; hint: string }> = {
  required: {
    label: "إجباري",
    hint: "لا يكتمل الطلب بدونه. الأفضل إذا كنت تتابع العملاء على واتساب.",
  },
  optional: { label: "اختياري", hint: "يكتبه من يريد." },
  hidden: { label: "مخفي", hint: "لا نطلبه من العميل." },
};

function DetailsFields({
  settings,
  onChange,
}: {
  settings: CheckoutSettings;
  onChange: () => void;
}) {
  return (
    <>
      <Section
        title="رقم الجوال"
        hint="يختار العميل دولته ويكتب رقمه، فيصلح الرقم لواتساب مباشرة."
      >
        <div className="grid gap-2 sm:grid-cols-3">
          {Object.entries(PHONE_CHOICES).map(([rule, { label, hint }]) => (
            <label
              key={rule}
              className="flex cursor-pointer items-start gap-2 rounded-lg border border-bone/15 p-3 text-sm hover:border-lilac has-checked:border-lilac has-checked:bg-brand/20"
            >
              <input
                type="radio"
                name="phone"
                value={rule}
                defaultChecked={rule === settings.phone}
                className="mt-1 accent-brand"
              />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="adm-hint block">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </Section>

      <Section title="ملاحظات العميل">
        <CheckboxField
          name="notes"
          label="إظهار خانة الملاحظات"
          hint="خانة اختيارية يكتب فيها العميل ما يريد."
          defaultChecked={settings.notes}
        />
      </Section>

      <Section
        title="خانات إضافية"
        hint="تظهر مرة واحدة لكل طلب مهما كانت المنتجات، مثل حساب ديسكورد. ما يخص منتجاً واحداً مكانه صفحة المنتج."
      >
        <FieldsEditor initial={settings.fields} onChange={onChange} />
      </Section>
    </>
  );
}

export function DetailsEditor({ settings }: { settings: CheckoutSettings }) {
  const form = useEditorForm(saveCheckoutSettingsAdminAction);
  return (
    <EditorLayout
      form={form}
      aside={
        <Section title="ما نطلبه دائماً">
          <p className="adm-hint">
            الاسم والبريد الإلكتروني إجباريان، لأن العميل يفتح طلبه برقم الطلب
            والبريد.
          </p>
        </Section>
      }
    >
      {/* Starts again after a save, so new questions keep the ids they got. */}
      <DetailsFields
        key={JSON.stringify(settings)}
        settings={settings}
        onChange={form.markDirty}
      />
    </EditorLayout>
  );
}
