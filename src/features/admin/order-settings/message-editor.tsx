"use client";

import { useId, useRef, useState } from "react";
import {
  AUTO_VALUES,
  type AutoValues,
  fillMessage,
  findManualBlanks,
  hasStrayBrace,
} from "@/features/orders/delivery-message";
import { DeliveryNote } from "@/features/orders/delivery-note";
import { FULFILLMENT_STATUS_CONFIG } from "@/features/orders/status";
import {
  SaveMessage,
  Section,
  TextField,
  useEditorForm,
  useStartOver,
} from "../editor-form";
import { createMessageAdminAction, updateMessageAdminAction } from "./actions";
import { MAX } from "./limits";
import type { AdminMessage } from "./queries";

export type MessageCategory = { slug: string; name: string };

const STATUS_HINTS: Record<AdminMessage["fulfillmentStatus"], string> = {
  fulfilled: "للكود أو الحساب أو تأكيد الشحن. لا تظهر قبل تأكيد الدفع.",
  processing: "لتخبر العميل أن العمل بدأ. لا تظهر قبل تأكيد الدفع.",
  issue: "لطلب بيانات ناقصة. تظهر أيضاً في الطلبات غير المدفوعة.",
};

/** Only to show the admin what a customer would read. */
const SAMPLE: AutoValues = {
  "اسم العميل": "أحمد",
  "رقم الطلب": "PV-20261229-A1B2C3",
  "اسم المنتج": "اسم المنتج هنا",
  "بيانات العميل": "معرّف اللاعب: 5123456789",
};

/** The whole form for adding a message, or changing the given one. */
export function MessageEditor({
  message,
  categories,
  onCreated,
}: {
  message?: AdminMessage;
  categories: readonly MessageCategory[];
  onCreated?: () => void;
}) {
  const { state, isPending, dirty, markDirty, formProps } = useEditorForm(
    message ? updateMessageAdminAction : createMessageAdminAction,
    onCreated,
  );
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState(message?.body ?? "");
  const manual = findManualBlanks(body);

  function insert(name: string) {
    const element = box.current;
    if (!element) return;
    const start = element.selectionStart;
    const added = `{${name}}`;
    setBody(body.slice(0, start) + added + body.slice(element.selectionEnd));
    markDirty();
    // The new text must be in the box before the cursor can go after it.
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + added.length, start + added.length);
    });
  }

  return (
    <form {...formProps}>
      {message && <input type="hidden" name="id" value={message.id} />}

      {/* Locked while saving, so no change can be made that is not sent. */}
      <fieldset
        disabled={isPending}
        className="grid min-w-0 items-start gap-4 xl:grid-cols-[1fr_19rem]"
      >
        <div className="min-w-0 space-y-4">
          <Section title="الرسالة">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="name"
                label="اسم الرسالة"
                required
                maxLength={MAX.messageName}
                defaultValue={message?.name}
                placeholder="كود التفعيل"
                hint="تراه أنت فقط داخل الطلب."
              />
              <div>
                <label htmlFor={`${id}-category`} className="adm-label">
                  تظهر في طلبات
                </label>
                <select
                  id={`${id}-category`}
                  name="categorySlug"
                  defaultValue={message?.categorySlug ?? ""}
                  className="adm-input"
                >
                  <option value="">كل الأقسام</option>
                  {categories.map(({ slug, name }) => (
                    <option key={slug} value={slug}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor={`${id}-body`} className="adm-label">
                النص <span className="text-hot">*</span>
              </label>
              <textarea
                ref={box}
                id={`${id}-body`}
                name="body"
                required
                rows={9}
                maxLength={MAX.messageBody}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                aria-describedby={`${id}-names`}
                placeholder={"مرحباً {اسم العميل}،\nالكود: {الكود}"}
                className="adm-input leading-relaxed"
              />
              <div id={`${id}-names`} className="mt-3 space-y-3">
                <div>
                  <p className="adm-hint mb-1.5">
                    خانات يملؤها المتجر. اضغط لإضافتها مكان المؤشر:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {AUTO_VALUES.map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => insert(name)}
                        className="adm-btn"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="adm-hint mb-1.5">
                    خانات تكتبها أنت داخل كل طلب. اضغط أحد هذه، أو اكتب أي اسم
                    بالعربية بين قوسين مثل {"{الكود}"}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {["الكود", "بريد الحساب", "كلمة المرور"].map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => insert(name)}
                        className="adm-btn"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {hasStrayBrace(body) && (
                <p role="alert" className="mt-2 text-sm font-semibold text-hot">
                  يوجد قوس {"{ }"} ناقص، أو اسم خانة ليس بأحرف عربية.
                </p>
              )}
            </div>
          </Section>

          <Section title="حالة الطلب بعد هذه الرسالة">
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                Object.keys(STATUS_HINTS) as AdminMessage["fulfillmentStatus"][]
              ).map((status) => (
                <label
                  key={status}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-bone/15 p-3 text-sm hover:border-lilac has-checked:border-lilac has-checked:bg-brand/20"
                >
                  <input
                    type="radio"
                    name="fulfillmentStatus"
                    value={status}
                    defaultChecked={
                      status === (message?.fulfillmentStatus ?? "fulfilled")
                    }
                    className="mt-1 accent-brand"
                  />
                  <span>
                    <span className="block font-semibold">
                      {FULFILLMENT_STATUS_CONFIG[status].badge}
                    </span>
                    <span className="adm-hint block">
                      {STATUS_HINTS[status]}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </Section>
        </div>

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-7">
          <Section title="الحفظ">
            <SaveMessage state={state} dirty={dirty} />
            <button
              type="submit"
              disabled={isPending}
              className="adm-btn-primary w-full"
            >
              {isPending
                ? "جارٍ الحفظ…"
                : message
                  ? "حفظ التعديلات"
                  : "إضافة الرسالة"}
            </button>
            {message && dirty && (
              <p className="adm-hint">لديك تعديلات غير محفوظة.</p>
            )}
          </Section>
          <Section title="هكذا يقرؤها العميل">
            {body.trim() ? (
              <DeliveryNote note={fillMessage(body, SAMPLE)} />
            ) : (
              <p className="text-sm text-bone/50">اكتب النص ليظهر هنا.</p>
            )}
            {manual.length > 0 && (
              <p className="adm-hint">
                ستكتب داخل الطلب: {manual.join("، ")}. لا يُحفظ الطلب وفيه خانة
                لم تُملأ.
              </p>
            )}
          </Section>
        </aside>
      </fieldset>
    </form>
  );
}

export function NewMessageEditor({
  categories,
}: {
  categories: readonly MessageCategory[];
}) {
  const { round, startOver } = useStartOver();
  return (
    <MessageEditor key={round} categories={categories} onCreated={startOver} />
  );
}
