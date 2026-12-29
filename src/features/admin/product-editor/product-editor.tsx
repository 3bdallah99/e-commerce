"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { Category } from "@/features/catalog/categories";
import { createProductAdminAction, updateProductAdminAction } from "../actions";
import {
  SaveMessage,
  Section,
  TextField,
  useEditorForm,
  useStartOver,
} from "../editor-form";
import type { AdminProduct } from "../queries";
import { formatMinorToSarInput } from "../validation";
import { DescriptionEditor } from "./description-editor";
import { FieldsEditor } from "./fields-editor";
import { ImagesEditor } from "./images-editor";
import { SpecsEditor } from "./specs-editor";
import { StepsEditor } from "./steps-editor";

/** What the form needs to know about each category. */
export type EditorCategory = Pick<
  Category,
  "slug" | "name" | "hidden" | "saleKind" | "defaultFields" | "deliverySteps"
>;

/** The whole form for adding a product, or changing the given one. */
export function ProductEditor({
  product,
  categories,
  initialCategory,
  onCreated,
}: {
  product?: AdminProduct;
  /** The category a new product starts in, by its slug. */
  initialCategory?: string;
  /** At least one. */
  categories: readonly EditorCategory[];
  onCreated?: () => void;
}) {
  const categoryId = useId();
  const { state, isPending, dirty, markDirty, formProps } = useEditorForm(
    product ? updateProductAdminAction : createProductAdminAction,
    onCreated,
  );
  const [categorySlug, setCategorySlug] = useState(
    product?.serviceType ?? initialCategory,
  );
  // Next.js keeps this form after leaving it, so a link to another category
  // may arrive later. A draft keeps its texts and only changes category.
  const [linkedCategory, setLinkedCategory] = useState(initialCategory);
  if (initialCategory !== linkedCategory) {
    setLinkedCategory(initialCategory);
    if (initialCategory || !dirty) setCategorySlug(initialCategory);
  }
  const category =
    categories.find(({ slug }) => slug === categorySlug) ??
    categories.find(({ hidden }) => !hidden) ??
    categories[0];
  const [uploading, setUploading] = useState(false);

  // A saved product's fields load again once new ones have an id. A new
  // product takes the category's fields, until the admin changes them.
  const [editedFields, setEditedFields] = useState<string | null>(null);
  const fieldsKey = product
    ? product.fields.map((field) => field.id).join()
    : (editedFields ??
      `${category.slug} ${JSON.stringify(category.defaultFields)}`);

  const busy = isPending || uploading;
  const archived = Boolean(product?.archivedAt);
  const published = Boolean(product?.active);

  return (
    <form {...formProps}>
      {product && (
        <>
          <input type="hidden" name="productId" value={product.id} />
          <input type="hidden" name="initialStock" value={product.stock} />
        </>
      )}

      {/* Locked while saving: a change made then would look saved but be lost.
          The values were already read when the form was submitted. */}
      <fieldset
        disabled={isPending}
        className="grid min-w-0 items-start gap-4 xl:grid-cols-[1fr_19rem]"
      >
        <div className="min-w-0 space-y-4">
          <Section title="الأساسيات">
            <TextField
              name="name"
              label="اسم المنتج"
              required
              maxLength={160}
              defaultValue={product?.name}
              placeholder="شحن 1800 شدة PUBG Mobile"
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                name="priceSar"
                label="السعر بالريال السعودي"
                required
                ltr
                inputMode="decimal"
                defaultValue={
                  product ? formatMinorToSarInput(product.priceMinor) : ""
                }
                placeholder="92.50"
              />
              <TextField
                // Shows the count in the database again after each save.
                key={product?.stock}
                name="stock"
                label="المخزون"
                required
                ltr
                inputMode="numeric"
                defaultValue={product?.stock ?? 25}
              />
              <div>
                <label htmlFor={categoryId} className="adm-label">
                  القسم<span className="text-hot"> *</span>
                </label>
                <select
                  id={categoryId}
                  name="serviceType"
                  value={category.slug}
                  onChange={(event) => setCategorySlug(event.target.value)}
                  className="adm-input"
                >
                  {categories.map(({ slug, name, hidden }) => (
                    <option key={slug} value={slug}>
                      {hidden ? `${name} (مخفي)` : name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <DescriptionEditor
              initial={product?.description ?? ""}
              onChange={markDirty}
            />
          </Section>

          <Section title="الصور">
            <ImagesEditor
              initialImages={
                product
                  ? [product.imageUrl, ...product.extraImages].filter(
                      (url) => url !== null,
                    )
                  : []
              }
              initialBanner={product?.bannerUrl ?? null}
              onBusyChange={setUploading}
              onChange={markDirty}
            />
          </Section>

          <Section
            title="معلومات يقرؤها العميل"
            hint="تظهر في صفحة المنتج. اكتب أي اسم وأي قيمة، مثل المنطقة أو اللغة أو طريقة التفعيل."
          >
            <SpecsEditor initial={product?.specs ?? []} onChange={markDirty} />
          </Section>

          <Section
            title="حقول يملؤها العميل"
            hint="نطلبها منه عند إتمام الطلب، وتظهر لك داخل الطلب مع زر نسخ."
          >
            <FieldsEditor
              key={fieldsKey}
              initial={
                product
                  ? product.fields
                  : category.defaultFields.map((field) => ({
                      ...field,
                      id: null,
                    }))
              }
              onChange={() => {
                setEditedFields(fieldsKey);
                markDirty();
              }}
            />
          </Section>

          <Section title="التسليم والضمان" hint="كل هذه الخانات اختيارية.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="deliveryLabel"
                label="سرعة التسليم"
                maxLength={100}
                defaultValue={product?.deliveryLabel}
                placeholder="شحن فوري بمعرّف اللاعب"
              />
              <TextField
                name="warranty"
                label="الضمان"
                maxLength={100}
                defaultValue={product ? product.warranty : "ضمان تفعيل كامل"}
                placeholder="ضمان 30 يوماً"
              />
              <TextField
                name="rentalDuration"
                label="مدة الإيجار أو الاشتراك"
                maxLength={60}
                defaultValue={product?.rentalDuration ?? ""}
                placeholder="إيجار 7 أيام"
                hint={
                  category.saleKind === "permanent"
                    ? "إذا تركتها فارغة يظهر للعميل «ملكية دائمة»."
                    : undefined
                }
              />
              <TextField
                name="platform"
                label="المنصة"
                ltr
                maxLength={80}
                defaultValue={product?.platform}
                placeholder="Android / iOS"
              />
            </div>
            <div>
              <h3 className="adm-label">خطوات الاستلام</h3>
              <StepsEditor
                initial={product?.deliverySteps ?? []}
                usual={category.deliverySteps}
                onChange={markDirty}
              />
            </div>
          </Section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-7">
          <Section title="الحفظ والنشر">
            <SaveMessage state={state} dirty={dirty} />
            <div className="flex flex-col gap-2">
              {!archived && (
                <button
                  type="submit"
                  name="active"
                  value="true"
                  disabled={busy}
                  className="adm-btn-primary"
                >
                  {isPending
                    ? "جارٍ الحفظ…"
                    : published
                      ? "حفظ التعديلات"
                      : "نشر في المتجر"}
                </button>
              )}
              <button
                type="submit"
                name="active"
                value="false"
                disabled={busy}
                className="adm-btn"
              >
                {published ? "حفظ وإخفاء من المتجر" : "حفظ دون نشر"}
              </button>
              {product && (
                <Link
                  href={`/preview/${product.id}`}
                  target="_blank"
                  className="adm-btn"
                >
                  معاينة
                </Link>
              )}
            </div>
            <p className="adm-hint">
              {uploading
                ? "انتظر حتى يكتمل رفع الصور."
                : !product
                  ? "احفظ دون نشر لتعاين المنتج قبل أن يراه العملاء."
                  : dirty
                    ? "لديك تعديلات غير محفوظة، والمعاينة تعرض آخر نسخة محفوظة."
                    : "المعاينة تعرض آخر نسخة محفوظة."}
            </p>
          </Section>

          <Section title="الظهور">
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                // Follows the list on the page of the store's look too.
                key={String(product?.featured)}
                type="checkbox"
                name="featured"
                defaultChecked={product?.featured}
                className="mt-1 h-4 w-4 accent-brand"
              />
              <span>
                منتج مميّز
                <span className="adm-hint block">
                  يظهر في أعلى الصفحة الرئيسية.
                </span>
              </span>
            </label>
            <TextField
              name="gameTitle"
              label="اسم اللعبة بالإنجليزية"
              ltr
              maxLength={80}
              defaultValue={product?.gameTitle}
              placeholder="PUBG Mobile"
              hint="يساعد في البحث والتصفية."
            />
            <TextField
              // Shows the link that was made for a product saved without one.
              key={product?.slug}
              name="slug"
              label="رابط المنتج"
              ltr
              maxLength={90}
              defaultValue={product?.slug}
              placeholder="pubg-mobile-uc-1800"
              hint={
                product
                  ? "إذا غيّرته فلن يعمل الرابط القديم."
                  : "بأحرف إنجليزية، أو اتركه فارغاً لننشئه لك."
              }
            />
          </Section>
        </aside>
      </fieldset>
    </form>
  );
}

export function NewProductEditor({
  categories,
  initialCategory,
}: {
  categories: readonly EditorCategory[];
  initialCategory?: string;
}) {
  const { round, startOver } = useStartOver();
  return (
    <ProductEditor
      key={round}
      categories={categories}
      initialCategory={initialCategory}
      onCreated={startOver}
    />
  );
}
