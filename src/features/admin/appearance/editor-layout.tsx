"use client";

import { SaveMessage, Section, type useEditorForm } from "../editor-form";

/** A form with its parts on one side and the save button on the other. */
export function EditorLayout({
  form,
  busy = false,
  children,
  aside,
}: {
  form: ReturnType<typeof useEditorForm>;
  /** While a picture is on its way. */
  busy?: boolean;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  const { state, isPending, dirty, formProps } = form;
  return (
    <form {...formProps}>
      {/* Locked while saving, so no change can be made that is not sent. */}
      <fieldset
        disabled={isPending}
        className="grid min-w-0 items-start gap-4 xl:grid-cols-[1fr_19rem]"
      >
        <div className="min-w-0 space-y-4">{children}</div>
        <aside className="min-w-0 space-y-4 xl:sticky xl:top-7">
          <Section title="الحفظ">
            <SaveMessage state={state} dirty={dirty} />
            <button
              type="submit"
              disabled={isPending || busy}
              className="adm-btn-primary w-full"
            >
              {isPending ? "جارٍ الحفظ…" : "حفظ ونشر في المتجر"}
            </button>
            <p className="adm-hint">
              {busy
                ? "انتظر حتى يكتمل رفع الصورة."
                : dirty
                  ? "لديك تعديلات غير محفوظة."
                  : "لا يتغيّر شيء عند العملاء قبل أن تحفظ."}
            </p>
          </Section>
          {aside}
        </aside>
      </fieldset>
    </form>
  );
}
