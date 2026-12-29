"use client";

import { useState } from "react";
import {
  PALETTES,
  type PaletteName,
  paletteStyle,
} from "@/features/appearance/palettes";
import type { Identity } from "@/features/appearance/settings";
import { BrandLogo } from "@/features/brand/logo";
import {
  CheckboxField,
  Section,
  TextAreaField,
  TextField,
  useEditorForm,
} from "../editor-form";
import { UploadButton } from "../product-editor/images-editor";
import { uploadImage, uploadLogo } from "../product-editor/upload-image";
import { saveIdentityAdminAction } from "./actions";
import { EditorLayout } from "./editor-layout";
import { MAX } from "./limits";

/** Some of the store's own parts, in the chosen colours. */
function Preview({ identity }: { identity: Identity }) {
  return (
    <section
      aria-label="معاينة"
      style={paletteStyle(identity.palette)}
      className="space-y-5 rounded-lg border border-dashed border-bone/20 bg-ink p-4 text-bone sm:p-5"
    >
      <p className="adm-hint">معاينة قبل الحفظ</p>
      <div className="stitch-b flex flex-wrap items-center justify-between gap-3 pb-4">
        <BrandLogo identity={identity} />
        <span className="btn-brand min-h-10 px-4 py-1.5 text-sm">السلة</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <p className="font-display text-2xl">
          <span className="marker">عنوان في المتجر</span>
        </p>
        <span className="btn-primary min-h-11 px-5 py-2 text-base">
          اطلب الآن
        </span>
        <span className="price-tag px-4 text-xl">69.00 ر.س.</span>
        <span className="stamp bg-brand px-2.5 text-sm">شحن فوري</span>
        <span className="text-sm text-lilac underline">رابط</span>
      </div>
      <div className="panel panel-raised p-3.5 text-sm text-bone/70">
        هكذا تظهر البطاقات والنصوص داخل المتجر.
      </div>
    </section>
  );
}

function UploadError({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="text-sm font-semibold text-hot">
      {text}
    </p>
  );
}

function PalettePicker({
  value,
  onChange,
}: {
  value: PaletteName;
  onChange: (name: PaletteName) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">ألوان المتجر</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(Object.keys(PALETTES) as PaletteName[]).map((name) => {
          const { label, ink, brand, lilac } = PALETTES[name];
          return (
            <label
              key={name}
              className="cursor-pointer rounded-lg border border-bone/20 p-2.5 text-sm hover:border-lilac has-checked:border-lilac has-checked:bg-brand/30 has-focus-visible:outline-2 has-focus-visible:outline-lilac"
            >
              <input
                type="radio"
                name="palette"
                value={name}
                checked={name === value}
                onChange={() => onChange(name)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className="mb-2 flex h-9 overflow-hidden rounded border border-bone/15"
              >
                {[ink, brand, lilac].map((color) => (
                  <span
                    key={color}
                    className="flex-1"
                    style={{ background: color }}
                  />
                ))}
              </span>
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function IdentityEditor({ identity }: { identity: Identity }) {
  const form = useEditorForm(saveIdentityAdminAction);
  const [draft, setDraft] = useState(identity);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<{ image: string; text: string }>();

  function change(changes: Partial<Identity>) {
    setDraft((current) => ({ ...current, ...changes }));
    form.markDirty();
  }

  async function upload<Result extends object>(
    image: "logo" | "share",
    result: Promise<Result | { error: string }>,
    onDone: (result: Result) => void,
  ) {
    setUploading(true);
    setError(undefined);
    const answer = await result;
    if ("error" in answer) setError({ image, text: String(answer.error) });
    else onDone(answer as Result);
    setUploading(false);
  }

  return (
    <EditorLayout form={form} busy={uploading}>
      <Section title="الاسم واللوجو">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            name="name"
            label="اسم المتجر"
            required
            maxLength={MAX.name}
            value={draft.name}
            onChange={(event) => change({ name: event.target.value })}
            hint="يظهر في أعلى المتجر وآخره وفي عنوان كل صفحة."
          />
          <TextField
            name="latinName"
            label="الاسم بالإنجليزية (اختياري)"
            ltr
            maxLength={MAX.latinName}
            value={draft.latinName}
            onChange={(event) => change({ latinName: event.target.value })}
            hint="بخط صغير تحت الاسم على الشاشات الكبيرة."
          />
        </div>

        <div className="space-y-3">
          <p className="adm-label !mb-0">اللوجو</p>
          <p className="adm-hint">
            {draft.logoUrl
              ? "نستخدمه أيضاً أيقونةً في تبويب المتصفح."
              : "يظهر الآن شعار المتجر الأصلي. الأنسب صورة PNG بخلفية شفافة."}
          </p>
          <input type="hidden" name="logoUrl" value={draft.logoUrl ?? ""} />
          <input type="hidden" name="iconUrl" value={draft.iconUrl ?? ""} />
          <div className="flex flex-wrap gap-2">
            <UploadButton
              label={draft.logoUrl ? "تغيير اللوجو" : "رفع لوجو"}
              busy={uploading}
              onFiles={([file]) =>
                upload("logo", uploadLogo(file), ({ url, iconUrl }) =>
                  change({ logoUrl: url, iconUrl }),
                )
              }
            />
            {draft.logoUrl && (
              <button
                type="button"
                onClick={() =>
                  change({ logoUrl: null, iconUrl: null, showName: true })
                }
                className="adm-btn"
              >
                الرجوع إلى الشعار الأصلي
              </button>
            )}
          </div>
          <UploadError text={error?.image === "logo" ? error.text : ""} />
          {draft.logoUrl && (
            <CheckboxField
              name="showName"
              label="إظهار اسم المتجر بجانب اللوجو"
              hint="أوقفه إذا كان الاسم مكتوباً داخل اللوجو نفسه."
              checked={draft.showName}
              onChange={(event) => change({ showName: event.target.checked })}
            />
          )}
        </div>
      </Section>

      <Section
        title="الألوان"
        hint="مجموعات جاهزة، كل واحدة منها تُبقي النصوص واضحة. الأبيض والأصفر والأخضر ثابتة فيها كلها."
      >
        <PalettePicker
          value={draft.palette}
          onChange={(palette) => change({ palette })}
        />
        <Preview identity={{ ...draft, name: draft.name.trim() || "الاسم" }} />
      </Section>

      <Section
        title="نتائج البحث ومشاركة الرابط"
        hint="ما يظهر في جوجل، وعند إرسال رابط المتجر في واتساب وغيره."
      >
        <TextField
          name="headline"
          label="عنوان قصير بعد الاسم"
          maxLength={MAX.headline}
          defaultValue={identity.headline}
          placeholder="شحن ألعاب، مفاتيح رقمية وتأجير حسابات"
        />
        <TextAreaField
          name="description"
          label="وصف المتجر"
          required
          maxLength={MAX.description}
          defaultValue={identity.description}
        />
        <div className="space-y-3">
          <p className="adm-label !mb-0">صورة المشاركة</p>
          <p className="adm-hint">
            {draft.shareImageUrl
              ? "تظهر هذه الصورة مع الرابط."
              : "الصورة الأصلية مكتوب عليها «بلاي فولت»، فإذا غيّرت اسم المتجر فارفع صورة جديدة. الأنسب 1200×630."}
          </p>
          <input
            type="hidden"
            name="shareImageUrl"
            value={draft.shareImageUrl ?? ""}
          />
          {/* biome-ignore lint/performance/noImgElement: preview of an uploaded file */}
          <img
            src={draft.shareImageUrl ?? "/brand/share.png"}
            alt="صورة المشاركة"
            className="aspect-[1200/630] w-full max-w-sm rounded-lg object-cover"
          />
          <div className="flex flex-wrap gap-2">
            <UploadButton
              label={draft.shareImageUrl ? "تغيير الصورة" : "رفع صورة"}
              busy={uploading}
              onFiles={([file]) =>
                upload(
                  "share",
                  uploadImage(file, { maxSide: 1200, portable: true }),
                  ({ url }) => change({ shareImageUrl: url }),
                )
              }
            />
            {draft.shareImageUrl && (
              <button
                type="button"
                onClick={() => change({ shareImageUrl: null })}
                className="adm-btn"
              >
                الرجوع إلى الصورة الأصلية
              </button>
            )}
          </div>
          <UploadError text={error?.image === "share" ? error.text : ""} />
        </div>
      </Section>
    </EditorLayout>
  );
}
