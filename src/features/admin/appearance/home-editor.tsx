"use client";

import { useId } from "react";
import {
  type Home,
  type HomeSection,
  type HomeSectionId,
  MAX_CAROUSEL,
  MAX_SPOTLIGHT,
} from "@/features/appearance/settings";
import { Section, TextField, useEditorForm } from "../editor-form";
import { RowButtons, useRows } from "../product-editor/rows";
import { saveHomeAdminAction } from "./actions";
import { EditorLayout } from "./editor-layout";
import { MAX } from "./limits";
import type { FeaturedChoice } from "./queries";

const SECTIONS: Record<
  HomeSectionId,
  { name: string; hint: string; hasText: boolean }
> = {
  spotlight: {
    name: "العروض المميزة",
    hint: "الصورة الكبيرة في الأعلى. تختار منتجاتها بالأسفل.",
    hasText: false,
  },
  categories: {
    name: "بطاقات الأقسام",
    hint: "تأتي من صفحة «الأقسام» وبترتيبها.",
    hasText: true,
  },
  carousel: {
    name: "العروض الدوّارة",
    hint: "كشّاف على الحاسوب، وبطاقة ثلاثية الأبعاد على الهاتف. تختار منتجاتها بالأسفل.",
    hasText: true,
  },
  catalog: {
    name: "كل العروض",
    hint: "البحث والتصفية وكل المنتجات. يظهر دائماً لأن روابط المتجر تصل إليه.",
    hasText: true,
  },
};

function SectionRows({
  initial,
  onChange,
}: {
  initial: readonly HomeSection[];
  onChange: () => void;
}) {
  const { rows, change, move } = useRows(initial, onChange);

  return (
    <div className="space-y-3">
      <input
        type="hidden"
        name="sections"
        value={JSON.stringify(rows.map(({ key: _, ...section }) => section))}
      />
      {rows.map((row, index) => {
        const { name, hint, hasText } = SECTIONS[row.id];
        return (
          <div
            key={row.key}
            className="space-y-3 rounded-lg border border-bone/12 p-3.5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                <h3 className="text-sm font-bold">
                  {index + 1}. {name}
                </h3>
                <p className="adm-hint">{hint}</p>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!row.hidden}
                    disabled={row.id === "catalog"}
                    onChange={(event) =>
                      change(row.key, { hidden: !event.target.checked })
                    }
                    className="h-4 w-4 accent-brand"
                  />
                  ظاهر
                </label>
                <RowButtons
                  name={name}
                  index={index}
                  count={rows.length}
                  onMove={move}
                />
              </div>
            </div>
            {!row.hidden && (
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  value={row.title}
                  onChange={(event) =>
                    change(row.key, { title: event.target.value })
                  }
                  aria-label={`عنوان ${name}`}
                  placeholder="العنوان (اختياري)"
                  maxLength={MAX.sectionTitle}
                  className="adm-input"
                />
                {hasText && (
                  <input
                    value={row.text}
                    onChange={(event) =>
                      change(row.key, { text: event.target.value })
                    }
                    aria-label={`النص تحت عنوان ${name}`}
                    placeholder="نص تحت العنوان (اختياري)"
                    maxLength={MAX.sectionText}
                    className="adm-input"
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const PROBLEMS = { hidden: "مخفي عن العملاء", "sold-out": "نفدت الكمية" };

/** Lets the admin choose products and put them in order. */
function ProductPicker({
  name,
  products,
  chosen,
  max = Number.POSITIVE_INFINITY,
  empty,
  needsImage = false,
  toValue,
  onChange,
}: {
  name: string;
  products: readonly FeaturedChoice[];
  chosen: readonly FeaturedChoice[];
  max?: number;
  /** What the store shows while nothing is chosen. */
  empty: string;
  /** Points out products without a picture. */
  needsImage?: boolean;
  toValue: (ids: string[]) => unknown;
  onChange: () => void;
}) {
  const selectId = useId();
  const { rows, add, remove, move } = useRows(chosen, onChange);
  const others = products.filter(
    ({ id }) => !rows.some((product) => product.id === id),
  );

  return (
    <div className="space-y-3">
      <input
        type="hidden"
        name={name}
        value={JSON.stringify(toValue(rows.map(({ id }) => id)))}
      />
      {rows.length === 0 ? (
        <p className="adm-hint">{empty}</p>
      ) : (
        <ol className="divide-y divide-bone/8 rounded-lg border border-bone/12">
          {rows.map((product, index) => (
            <li
              key={product.key}
              className="flex items-center gap-3 px-3 py-2 text-sm"
            >
              <span className="h-12 w-9 shrink-0 overflow-hidden rounded bg-ink-3">
                {product.imageUrl && (
                  // biome-ignore lint/performance/noImgElement: small picture in the dashboard
                  <img
                    src={product.imageUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold">
                  {product.name}
                </span>
                {product.problem && (
                  <span className="adm-tag me-1.5 mt-1 bg-tag/15 text-tag">
                    {PROBLEMS[product.problem]}
                  </span>
                )}
                {needsImage && !product.imageUrl && (
                  <span className="adm-tag mt-1 bg-tag/15 text-tag">
                    بلا صورة
                  </span>
                )}
              </span>
              <RowButtons
                name={product.name}
                index={index}
                count={rows.length}
                onMove={move}
                onRemove={() => remove(product.key)}
              />
            </li>
          ))}
        </ol>
      )}
      {rows.length >= max ? (
        <p className="adm-hint">
          وصلت إلى الحد الأقصى ({max}). احذف منتجاً لتضيف غيره.
        </p>
      ) : (
        others.length > 0 && (
          <div>
            <label htmlFor={selectId} className="adm-label">
              إضافة منتج
            </label>
            <select
              id={selectId}
              value=""
              onChange={(event) => {
                const choice = others.find(
                  ({ id }) => id === event.target.value,
                );
                if (choice) add(choice);
              }}
              className="adm-input"
            >
              <option value="">اختر منتجاً لإضافته…</option>
              {others.map(({ id, name, problem }) => (
                <option key={id} value={id}>
                  {problem ? `${name} (${PROBLEMS[problem]})` : name}
                </option>
              ))}
            </select>
          </div>
        )
      )}
    </div>
  );
}

export function HomeEditor({
  home,
  products,
}: {
  home: Home;
  products: readonly FeaturedChoice[];
}) {
  const form = useEditorForm(saveHomeAdminAction);
  const featured = products.filter((product) => product.featured);
  const featuredIds = featured.map(({ id }) => id);
  // One that was archived since then is no longer in the list.
  const carousel = home.carousel.flatMap(
    (id) => products.find((product) => product.id === id) ?? [],
  );
  return (
    <EditorLayout form={form}>
      <Section
        title="أجزاء الصفحة"
        hint="رتّبها بالأسهم. اترك العنوان فارغاً ليظهر الجزء بلا عنوان."
      >
        <SectionRows initial={home.sections} onChange={form.markDirty} />
      </Section>
      <Section
        title="منتجات الواجهة"
        hint={`يظهر منها أول ${MAX_SPOTLIGHT} متوفرة في المخزون، وتتقدّم أيضاً في قائمة كل العروض.`}
      >
        <ProductPicker
          // Starts from the saved list again after each save.
          key={featuredIds.join()}
          name="featured"
          products={products}
          chosen={featured}
          empty="لم تختر منتجات، فتظهر أحدث ثلاثة منتجات."
          toValue={(after) => ({ before: featuredIds, after })}
          onChange={form.markDirty}
        />
      </Section>
      <Section
        title="منتجات العروض الدوّارة"
        hint={`حتى ${MAX_CAROUSEL} منتجات بالترتيب الذي تختاره. ما نفدت كميته أو أخفيته لا يظهر حتى يعود، وإن لم يبقَ منها شيء تظهر المنتجات المعتادة. الصورة الطولية (3:4) هي الأنسب.`}
      >
        <ProductPicker
          key={carousel.map(({ id }) => id).join()}
          name="carousel"
          products={products}
          chosen={carousel}
          max={MAX_CAROUSEL}
          empty={`لم تختر منتجات، فتظهر أول ${MAX_CAROUSEL} متوفرة: المميزة ثم الأحدث.`}
          needsImage
          toValue={(ids) => ids}
          onChange={form.markDirty}
        />
      </Section>
      <Section title="خانة البحث">
        <TextField
          name="searchHint"
          label="النص الباهت داخل خانة البحث"
          maxLength={MAX.searchHint}
          defaultValue={home.searchHint}
        />
      </Section>
    </EditorLayout>
  );
}
