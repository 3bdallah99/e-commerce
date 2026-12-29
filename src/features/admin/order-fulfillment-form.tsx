"use client";

import { useActionState, useEffect, useState } from "react";
import { appendMessage } from "@/features/orders/delivery-message";
import {
  allowedFulfillmentStatuses,
  FULFILLMENT_STATUS_CONFIG,
  FULFILLMENT_STATUS_KEYS,
} from "@/features/orders/status";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import type { AdminMutationState } from "./action-result";
import { updateOrderFulfillmentAdminAction } from "./actions";
import { NotifyCustomer } from "./notify-customer";
import {
  type MessageTarget,
  type OpenMessage,
  OrderMessagePicker,
  type ReadyMessage,
} from "./order-message-picker";
import { MAX } from "./order-settings/limits";
import { statusAfterMessages } from "./order-state";

const INITIAL_STATE: AdminMutationState = {};

function toDateTimeLocalValue(date: Date | null): string {
  if (!date) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function OrderFulfillmentForm({
  orderId,
  orderStatus,
  initialFulfillmentStatus,
  initialFulfillmentNote,
  initialRentalExpiresAt,
  hasRental,
  messages,
  targets,
  notice,
}: {
  orderId: string;
  orderStatus: string;
  initialFulfillmentStatus: string;
  initialFulfillmentNote: string;
  initialRentalExpiresAt: Date | null;
  hasRental: boolean;
  messages: readonly ReadyMessage[];
  targets: readonly MessageTarget[];
  notice: Omit<
    React.ComponentProps<typeof NotifyCustomer>,
    "orderId" | "unsaved"
  >;
}) {
  const [state, formAction, isPending] = useActionState(
    updateOrderFulfillmentAdminAction,
    INITIAL_STATE,
  );
  const [statusValue, setStatusValue] = useState(initialFulfillmentStatus);
  const [noteValue, setNoteValue] = useState(initialFulfillmentNote);
  const [presetDaysValue, setPresetDaysValue] = useState("");
  const [expiresValue, setExpiresValue] = useState(() =>
    toDateTimeLocalValue(initialRentalExpiresAt),
  );

  const [openMessage, setOpenMessage] = useState<OpenMessage | null>(null);
  /** The status of the message picked for each product, by item id. */
  const [picked, setPicked] = useState<
    Record<string, ReadyMessage["fulfillmentStatus"]>
  >({});

  useEffect(() => {
    setStatusValue(initialFulfillmentStatus);
  }, [initialFulfillmentStatus]);

  useEffect(() => {
    setNoteValue(initialFulfillmentNote);
  }, [initialFulfillmentNote]);

  useEffect(() => {
    setExpiresValue(toDateTimeLocalValue(initialRentalExpiresAt));
    setPresetDaysValue("");
  }, [initialRentalExpiresAt]);

  const allowedStatuses = allowedFulfillmentStatuses(orderStatus);
  const isPaid = orderStatus === "paid";

  // Before payment only a message that asks for something can be used.
  const offered = messages.filter(({ fulfillmentStatus }) =>
    allowedStatuses.includes(fulfillmentStatus),
  );
  const unsaved =
    statusValue !== initialFulfillmentStatus ||
    noteValue.trim() !== initialFulfillmentNote ||
    presetDaysValue !== "" ||
    expiresValue !== toDateTimeLocalValue(initialRentalExpiresAt);

  const itemIds = targets.map(({ itemId }) => itemId);
  const waiting = targets.filter(({ itemId }) => !picked[itemId]);
  const suggestedStatus = statusAfterMessages(
    itemIds,
    picked,
    initialFulfillmentStatus,
  );
  // Why the status is not the one of the message that was just picked.
  const isHeldBack =
    waiting.length > 0 &&
    waiting.length < targets.length &&
    Object.values(picked).every((status) => status === "fulfilled") &&
    statusValue === suggestedStatus &&
    suggestedStatus !== "fulfilled";

  const needsEndDate =
    isPaid &&
    !expiresValue &&
    !presetDaysValue &&
    (statusValue === "fulfilled"
      ? hasRental
      : targets.some(
          ({ itemId, isRental }) =>
            isRental && picked[itemId] === "fulfilled" && noteValue.trim(),
        ));
  const blocked = openMessage
    ? "أكمل الرسالة الجاهزة واضغط «ضعها في الرسالة»، أو ألغها، قبل الحفظ."
    : needsEndDate
      ? "حدد موعد انتهاء الإيجار قبل الحفظ، فالعميل يراه في صفحة طلبه."
      : null;

  function insertMessage(
    itemId: string,
    text: string,
    status: ReadyMessage["fulfillmentStatus"],
  ) {
    const next = { ...picked, [itemId]: status };
    setPicked(next);
    setNoteValue((note) => appendMessage(note, text));
    setStatusValue(
      statusAfterMessages(itemIds, next, initialFulfillmentStatus),
    );
  }

  function clearNote() {
    setNoteValue("");
    if (Object.keys(picked).length === 0) return;
    setPicked({});
    setStatusValue(initialFulfillmentStatus);
  }

  const notePlaceholder = hasRental
    ? "اكتب بيانات الحساب المستأجر (البريد، الرمز المؤقت، وخطوات الدخول على المنصة)…"
    : "اكتب كود التفعيل، أو تأكيد إتمام الشحن، أو تعليمات الاستلام للعميل…";

  return (
    <form
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      className="adm-card space-y-4 p-5"
    >
      <h2 className="font-bold">التسليم</h2>
      <input type="hidden" name="orderId" value={orderId} />

      {state.message && (
        <div
          role="status"
          className={`rounded-lg border px-3.5 py-2 text-xs font-bold ${
            state.ok
              ? "border-ok/60 bg-ok/10 text-ok"
              : "border-hot/60 bg-hot/10 text-hot"
          }`}
        >
          {state.message}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={`fulfill-status-${orderId}`} className="adm-label">
            حالة الطلب
          </label>
          <select
            id={`fulfill-status-${orderId}`}
            name="fulfillmentStatus"
            value={statusValue}
            onChange={(e) => setStatusValue(e.target.value)}
            className="adm-input"
          >
            {FULFILLMENT_STATUS_KEYS.map((key) => (
              <option
                key={key}
                value={key}
                disabled={!allowedStatuses.includes(key)}
              >
                {FULFILLMENT_STATUS_CONFIG[key].badge}
              </option>
            ))}
          </select>
          {isHeldBack && (
            <p className="adm-hint">
              لم تختر رسالة بعد لـ:{" "}
              {waiting.map((t) => t.productName).join("، ")}. إن سلّمته من قبل،
              فغيّر الحالة بنفسك.
            </p>
          )}
        </div>
      </div>

      {!isPaid && (
        <p className="text-sm font-semibold text-tag">
          لم يُدفع هذا الطلب بعد. لا يمكن تسليمه، ولا تكتب أي كود أو بيانات حساب
          في رسالة العميل قبل تأكيد الدفع.
        </p>
      )}

      {isPaid && (hasRental || initialRentalExpiresAt) && (
        <div className="grid gap-3 rounded-lg border border-tag/35 bg-tag/5 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor={`preset-${orderId}`} className="adm-label">
              تفعيل مدة تأجير سريعة
            </label>
            <select
              id={`preset-${orderId}`}
              name="rentalPresetDays"
              value={presetDaysValue}
              onChange={(e) => setPresetDaysValue(e.target.value)}
              className="adm-input"
            >
              <option value="">تحديد التاريخ يدوياً / الإبقاء على الحالي</option>
              <option value="7">تفعيل إيجار 7 أيام من الآن</option>
              <option value="14">تفعيل إيجار 14 يوماً من الآن</option>
              <option value="30">تفعيل إيجار 30 يوماً من الآن</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor={`expires-${orderId}`} className="adm-label">
              أو تاريخ انتهاء الإيجار الدقيق
            </label>
            <input
              id={`expires-${orderId}`}
              name="rentalExpiresAt"
              type="datetime-local"
              dir="ltr"
              value={expiresValue}
              onChange={(e) => setExpiresValue(e.target.value)}
              className="adm-input text-start"
            />
          </div>
        </div>
      )}

      <OrderMessagePicker
        messages={offered}
        targets={targets}
        open={openMessage}
        onOpen={setOpenMessage}
        onPick={insertMessage}
      />

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <label htmlFor={`note-${orderId}`} className="adm-label">
            رسالة إلى العميل (تظهر في صفحة طلبه)
          </label>
          {noteValue && (
            <button
              type="button"
              onClick={clearNote}
              className="mb-1 cursor-pointer text-xs font-bold text-lilac hover:underline"
            >
              مسح الرسالة
            </button>
          )}
        </div>
        <textarea
          id={`note-${orderId}`}
          name="fulfillmentNote"
          rows={7}
          maxLength={MAX.note}
          value={noteValue}
          onChange={(e) => setNoteValue(e.target.value)}
          placeholder={notePlaceholder}
          className="adm-input leading-relaxed"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <button
          type="submit"
          disabled={isPending || blocked !== null}
          className="adm-btn-primary"
        >
          <span>{isPending ? "جارٍ الحفظ…" : "حفظ"}</span>
        </button>
        {blocked && (
          <p role="status" className="text-sm font-semibold text-tag">
            {blocked}
          </p>
        )}
      </div>

      <div className="border-t border-bone/12 pt-4">
        <NotifyCustomer
          orderId={orderId}
          unsaved={unsaved || openMessage !== null}
          {...notice}
        />
      </div>
    </form>
  );
}
