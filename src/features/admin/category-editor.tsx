"use client";

import { useState } from "react";
import type { CategoryColor, CategoryIcon } from "@/db/schema";
import { BidiText } from "@/features/catalog/bidi-text";
import {
  CATEGORY_COLORS,
  type Category,
  SALE_KIND_LABELS,
} from "@/features/catalog/categories";
import { CategoryBadge } from "@/features/catalog/category-badge";
import {
  CATEGORY_ICONS,
  CategoryIcon as CategoryIconView,
} from "@/features/catalog/category-icons";
import {
  createCategoryAdminAction,
  updateCategoryAdminAction,
} from "./category-actions";
import {
  MAX_CATEGORY_CTA,
  MAX_CATEGORY_NAME,
  MAX_CATEGORY_SLUG,
  MAX_CATEGORY_SUMMARY,
} from "./category-limits";
import {
  SaveMessage,
  Section,
  TextField,
  useEditorForm,
  useStartOver,
} from "./editor-form";
import { FieldsEditor } from "./product-editor/fields-editor";
import { StepsEditor } from "./product-editor/steps-editor";

const OPTION =
  "flex cursor-pointer items-center justify-center rounded-lg border border-bone/20 hover:border-lilac has-checked:border-lilac has-checked:bg-brand/30 has-focus-visible:outline-2 has-focus-visible:outline-lilac";

/** The whole form for adding a category, or changing the given one. */
export function CategoryEditor({
  category,
  onCreated,
}: {
  category?: Category;
  onCreated?: () => void;
}) {
  const { state, isPending, dirty, markDirty, formProps } = useEditorForm(
    category ? updateCategoryAdminAction : createCategoryAdminAction,
    onCreated,
  );
  const [name, setName] = useState(category?.name ?? "");
  const [badge, setBadge] = useState(category?.badge ?? "");
  const [summary, setSummary] = useState(category?.summary ?? "");
  const [icon, setIcon] = useState<CategoryIcon>(category?.icon ?? "gift");
  const [color, setColor] = useState<CategoryColor>(category?.color ?? "ok");

  return (
    <form {...formProps}>
      {category && <input type="hidden" name="slug" value={category.slug} />}

      {/* Locked while saving, so no change can be made that is not sent. */}
      <fieldset
        disabled={isPending}
        className="grid min-w-0 items-start gap-4 xl:grid-cols-[1fr_19rem]"
      >
        <div className="min-w-0 space-y-4">
          <Section title="الأساسيات">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="name"
                label="اسم القسم"
                required
                maxLength={MAX_CATEGORY_NAME}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="بطاقات الهدايا"
              />
              <TextField
                name="badge"
                label="الكلمة التي على صور المنتجات"
                maxLength={MAX_CATEGORY_NAME}
                value={badge}
                onChange={(event) => setBadge(event.target.value)}
                placeholder={name || "بطاقة هدية"}
                hint="اتركها فارغة لاستخدام اسم القسم."
              />
              <TextField
                name="ctaLabel"
                label="نص زر الشراء"
                required
                maxLength={MAX_CATEGORY_CTA}
                defaultValue={category?.ctaLabel ?? "اطلب الآن"}
                placeholder="اطلب الآن"
              />
              {!category && (
                <TextField
                  name="slug"
                  label="رابط القسم"
                  ltr
                  maxLength={MAX_CATEGORY_SLUG}
                  placeholder="gift-cards"
                  hint="بأحرف إنجليزية، أو اتركه فارغاً لننشئه لك. لا يتغيّر بعد الحفظ."
                />
              )}
            </div>
            <TextField
              name="summary"
              label="وصف قصير (اختياري)"
              maxLength={MAX_CATEGORY_SUMMARY}
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              placeholder="بطاقات رقمية تصلك فور الدفع."
              hint="يظهر تحت اسم القسم في الصفحة الرئيسية."
            />
          </Section>

          <Section title="نوع البيع">
            <div className="grid gap-2 sm:grid-cols-3">
              {Object.entries(SALE_KIND_LABELS).map(([kind, text]) => (
                <label
                  key={kind}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-bone/15 p-3 text-sm hover:border-lilac has-checked:border-lilac has-checked:bg-brand/20"
                >
                  <input
                    type="radio"
                    name="saleKind"
                    value={kind}
                    defaultChecked={
                      kind === (category?.saleKind ?? "permanent")
                    }
                    className="mt-1 accent-brand"
                  />
                  <span>
                    <span className="block font-semibold">{text.label}</span>
                    <span className="adm-hint block">{text.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </Section>

          <Section
            title="حقول جاهزة للمنتجات الجديدة"
            hint="أي منتج جديد في هذا القسم يبدأ بهذه الحقول، ويمكنك تعديلها داخل المنتج. المنتجات الموجودة لا تتغيّر."
          >
            <FieldsEditor
              initial={(category?.defaultFields ?? []).map((field) => ({
                ...field,
                id: null,
              }))}
              onChange={markDirty}
            />
          </Section>

          <Section
            title="خطوات الاستلام"
            hint="تظهر في كل منتج بالقسم ليست له خطوات خاصة به."
          >
            <StepsEditor
              initial={category?.deliverySteps ?? []}
              usual={[]}
              onChange={markDirty}
            />
          </Section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-7">
          <Section title="الحفظ">
            <SaveMessage state={state} dirty={dirty} />
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                // Follows the show and hide buttons in the list too.
                key={String(category?.hidden)}
                type="checkbox"
                name="visible"
                defaultChecked={!category?.hidden}
                className="mt-1 h-4 w-4 accent-brand"
              />
              <span>
                ظاهر في المتجر
                <span className="adm-hint block">
                  إخفاء القسم يخفي منتجاته أيضاً ويوقف بيعها.
                </span>
              </span>
            </label>
            <button
              type="submit"
              disabled={isPending}
              className="adm-btn-primary w-full"
            >
              {isPending
                ? "جارٍ الحفظ…"
                : category
                  ? "حفظ التعديلات"
                  : "إضافة القسم"}
            </button>
            {category && dirty && (
              <p className="adm-hint">لديك تعديلات غير محفوظة.</p>
            )}
          </Section>

          <Section title="الشكل">
            <div className="space-y-3 rounded-lg border border-dashed border-bone/20 p-4">
              <p className="adm-hint">هكذا يظهر للعميل</p>
              <CategoryBadge
                badge={badge.trim() || name.trim() || "الكلمة"}
                color={color}
                className="text-sm"
              />
              <div className="space-y-2">
                <span
                  className={`stamp inline-flex items-center gap-1.5 px-2.5 py-1 text-base ${CATEGORY_COLORS[color].className}`}
                >
                  <CategoryIconView name={icon} className="h-4 w-4" />
                  <span>{name.trim() || "اسم القسم"}</span>
                </span>
                {summary.trim() && (
                  <p className="break-words text-xs leading-relaxed text-bone/65">
                    <BidiText text={summary} />
                  </p>
                )}
              </div>
            </div>
            <fieldset>
              <legend className="adm-label">اللون</legend>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(CATEGORY_COLORS) as CategoryColor[]).map(
                  (key) => (
                    <label
                      key={key}
                      className={`${OPTION} gap-2 px-2 py-2 text-xs`}
                    >
                      <input
                        type="radio"
                        name="color"
                        value={key}
                        checked={key === color}
                        onChange={() => setColor(key)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 rounded ${CATEGORY_COLORS[key].className}`}
                      />
                      {CATEGORY_COLORS[key].label}
                    </label>
                  ),
                )}
              </div>
            </fieldset>
            <fieldset>
              <legend className="adm-label">الأيقونة</legend>
              <div className="grid grid-cols-5 gap-2">
                {(Object.keys(CATEGORY_ICONS) as CategoryIcon[]).map((key) => (
                  <label
                    key={key}
                    title={CATEGORY_ICONS[key].label}
                    className={`${OPTION} h-11`}
                  >
                    <input
                      type="radio"
                      name="icon"
                      value={key}
                      checked={key === icon}
                      onChange={() => setIcon(key)}
                      aria-label={CATEGORY_ICONS[key].label}
                      className="sr-only"
                    />
                    <CategoryIconView name={key} className="h-5 w-5" />
                  </label>
                ))}
              </div>
            </fieldset>
          </Section>
        </aside>
      </fieldset>
    </form>
  );
}

export function NewCategoryEditor() {
  const { round, startOver } = useStartOver();
  return <CategoryEditor key={round} onCreated={startOver} />;
}
