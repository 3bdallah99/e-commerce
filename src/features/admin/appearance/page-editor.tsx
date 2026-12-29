"use client";

import {
  SaveMessage,
  Section,
  TextField,
  useEditorForm,
  useStartOver,
} from "../editor-form";
import { DescriptionEditor } from "../product-editor/description-editor";
import { MAX } from "./limits";
import {
  createStorePageAdminAction,
  updateStorePageAdminAction,
} from "./page-actions";
import type { AdminStorePage } from "./queries";

/** The whole form for adding a page, or changing the given one. */
export function StorePageEditor({
  page,
  onCreated,
}: {
  page?: AdminStorePage;
  onCreated?: () => void;
}) {
  const { state, isPending, dirty, markDirty, formProps } = useEditorForm(
    page ? updateStorePageAdminAction : createStorePageAdminAction,
    onCreated,
  );
  const published = Boolean(page?.published);

  return (
    <form {...formProps}>
      {page && <input type="hidden" name="slug" value={page.slug} />}

      {/* Locked while saving, so no change can be made that is not sent. */}
      <fieldset
        disabled={isPending}
        className="grid min-w-0 items-start gap-4 xl:grid-cols-[1fr_19rem]"
      >
        <div className="min-w-0 space-y-4">
          <Section title="الصفحة">
            <TextField
              name="title"
              label="العنوان"
              required
              maxLength={MAX.pageTitle}
              defaultValue={page?.title}
              placeholder="سياسة الاسترجاع"
            />
            {!page && (
              <TextField
                name="slug"
                label="رابط الصفحة"
                ltr
                maxLength={40}
                placeholder="about-us"
                hint="بأحرف إنجليزية، أو اتركه فارغاً لننشئه لك. لا يتغيّر بعد الحفظ."
              />
            )}
            <DescriptionEditor
              name="body"
              label="النص"
              initial={page?.body ?? ""}
              maxLength={MAX.pageBody}
              rows={18}
              placeholder="اكتب النص هنا. استخدم الأزرار للعناوين والقوائم."
              onChange={markDirty}
            />
          </Section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-7">
          <Section title="الحفظ والنشر">
            <SaveMessage state={state} dirty={dirty} />
            <div className="flex flex-col gap-2">
              <button
                type="submit"
                name="published"
                value="true"
                disabled={isPending}
                className="adm-btn-primary"
              >
                {isPending
                  ? "جارٍ الحفظ…"
                  : published
                    ? "حفظ التعديلات"
                    : "نشر في المتجر"}
              </button>
              <button
                type="submit"
                name="published"
                value="false"
                disabled={isPending}
                className="adm-btn"
              >
                {published ? "حفظ وإخفاء من المتجر" : "حفظ دون نشر"}
              </button>
            </div>
            <p className="adm-hint">
              {dirty
                ? "لديك تعديلات غير محفوظة."
                : "الصفحات المنشورة تظهر روابطها في آخر كل صفحة."}
            </p>
          </Section>
        </aside>
      </fieldset>
    </form>
  );
}

export function NewStorePageEditor() {
  const { round, startOver } = useStartOver();
  return <StorePageEditor key={round} onCreated={startOver} />;
}
