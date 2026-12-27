"use client";

import { useActionState, useEffect, useState } from "react";
import { SERVICE_LABELS, SERVICE_TYPES } from "@/features/catalog/categories";
import {
  BoltIcon,
  CheckCircleIcon,
  LinkCopyIcon,
} from "@/features/catalog/icons";
import {
  FULFILLMENT_STATUS_CONFIG,
  FULFILLMENT_STATUS_KEYS,
} from "@/features/orders/status";
import {
  type AdminMutationState,
  createProductAdminAction,
  updateOrderFulfillmentAdminAction,
  updateProductAdminAction,
} from "./actions";
import type { AdminProductRecord } from "./queries";
import { formatMinorToSarInput } from "./validation";

const INITIAL_STATE: AdminMutationState = {};

function toDateTimeLocalValue(date: Date | null): string {
  if (!date) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminOrderFulfillmentForm({
  orderId,
  initialFulfillmentStatus,
  initialPlayerAccountId,
  initialFulfillmentNote,
  initialRentalExpiresAt,
  hasTopup,
  hasRental,
}: {
  orderId: string;
  initialFulfillmentStatus: string;
  initialPlayerAccountId: string;
  initialFulfillmentNote: string;
  initialRentalExpiresAt: Date | null;
  hasTopup: boolean;
  hasRental: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    updateOrderFulfillmentAdminAction,
    INITIAL_STATE,
  );
  const [statusValue, setStatusValue] = useState(initialFulfillmentStatus);
  const [playerIdValue, setPlayerIdValue] = useState(initialPlayerAccountId);
  const [noteValue, setNoteValue] = useState(initialFulfillmentNote);
  const [presetDaysValue, setPresetDaysValue] = useState("");
  const [expiresValue, setExpiresValue] = useState(() =>
    toDateTimeLocalValue(initialRentalExpiresAt),
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setStatusValue(initialFulfillmentStatus);
  }, [initialFulfillmentStatus]);

  useEffect(() => {
    setPlayerIdValue(initialPlayerAccountId);
  }, [initialPlayerAccountId]);

  useEffect(() => {
    setNoteValue(initialFulfillmentNote);
  }, [initialFulfillmentNote]);

  useEffect(() => {
    setExpiresValue(toDateTimeLocalValue(initialRentalExpiresAt));
    setPresetDaysValue("");
  }, [initialRentalExpiresAt]);

  async function handleCopyPlayerId() {
    if (!playerIdValue) return;
    try {
      await navigator.clipboard.writeText(playerIdValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const notePlaceholder = hasRental
    ? "اكتب بيانات الحساب المستأجر (البريد، الرمز المؤقت، وخطوات الدخول على المنصة)…"
    : hasTopup
      ? "اكتب تأكيد إتمام شحن العملات لمعرّف اللاعب أو سبب تعليق المعرّف…"
      : "اكتب كود التفعيل الرقمي أو تعليمات الاستلام للعميل…";

  return (
    <form
      action={formAction}
      className="space-y-3.5 rounded-xl border-2 border-bone/15 bg-ink p-4"
    >
      <input type="hidden" name="orderId" value={orderId} />

      {state.message && (
        <div
          role="status"
          className={`rounded-lg border-2 px-3.5 py-2 text-xs font-bold ${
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
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`player-${orderId}`}
              className="block text-xs font-bold text-bone/85"
            >
              معرّف اللاعب / الحساب (Player ID)
            </label>
            {playerIdValue && (
              <button
                type="button"
                onClick={handleCopyPlayerId}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-tag hover:text-lilac"
              >
                {copied ? (
                  <>
                    <CheckCircleIcon className="h-3.5 w-3.5 text-ok" />
                    <span className="text-ok">تم النسخ</span>
                  </>
                ) : (
                  <>
                    <LinkCopyIcon className="h-3.5 w-3.5" />
                    <span>نسخ المعرّف</span>
                  </>
                )}
              </button>
            )}
          </div>
          <input
            id={`player-${orderId}`}
            name="playerAccountId"
            type="text"
            dir="ltr"
            value={playerIdValue}
            onChange={(e) => setPlayerIdValue(e.target.value)}
            placeholder="PUBG ID / Epic ID / MLBB User (Zone)"
            className="field min-h-11 w-full px-3.5 py-2 text-start font-mono text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`fulfill-status-${orderId}`}
            className="block text-xs font-bold text-bone/85"
          >
            حالة الشحن والتسليم الرقمي
          </label>
          <select
            id={`fulfill-status-${orderId}`}
            name="fulfillmentStatus"
            value={statusValue}
            onChange={(e) => setStatusValue(e.target.value)}
            className="field min-h-11 w-full px-3.5 py-2 text-base sm:text-sm"
          >
            {FULFILLMENT_STATUS_KEYS.map((key) => (
              <option key={key} value={key}>
                {FULFILLMENT_STATUS_CONFIG[key].badge}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(hasRental || initialRentalExpiresAt) && (
        <div className="grid gap-3 rounded-lg border border-tag/35 bg-tag/5 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label
              htmlFor={`preset-${orderId}`}
              className="block text-xs font-bold text-tag"
            >
              تفعيل مدة تأجير سريعة
            </label>
            <select
              id={`preset-${orderId}`}
              name="rentalPresetDays"
              value={presetDaysValue}
              onChange={(e) => setPresetDaysValue(e.target.value)}
              className="field min-h-11 w-full px-3 py-2 text-base sm:text-sm"
            >
              <option value="">تحديد التاريخ يدوياً / الإبقاء على الحالي</option>
              <option value="7">تفعيل إيجار 7 أيام من الآن</option>
              <option value="14">تفعيل إيجار 14 يوماً من الآن</option>
              <option value="30">تفعيل إيجار 30 يوماً من الآن</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor={`expires-${orderId}`}
              className="block text-xs font-bold text-bone/85"
            >
              أو تاريخ انتهاء الإيجار الدقيق
            </label>
            <input
              id={`expires-${orderId}`}
              name="rentalExpiresAt"
              type="datetime-local"
              dir="ltr"
              value={expiresValue}
              onChange={(e) => setExpiresValue(e.target.value)}
              className="field min-h-11 w-full px-3 py-2 text-start font-mono text-base sm:text-sm"
            />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor={`note-${orderId}`}
          className="block text-xs font-bold text-bone/85"
        >
          رسالة التسليم للعميل (تظهر لصاحب الطلب في صفحة طلبه)
        </label>
        <textarea
          id={`note-${orderId}`}
          name="fulfillmentNote"
          rows={2}
          value={noteValue}
          onChange={(e) => setNoteValue(e.target.value)}
          placeholder={notePlaceholder}
          className="field w-full px-3.5 py-2 text-base sm:text-sm"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="btn-primary min-h-11 px-5 py-2 text-base"
        >
          <BoltIcon className="h-4 w-4" />
          <span>{isPending ? "جارٍ الحفظ…" : "حفظ وتحديث التسليم الرقمي"}</span>
        </button>
      </div>
    </form>
  );
}

export function AdminProductForm({
  product,
}: {
  product?: AdminProductRecord;
}) {
  const isEdit = Boolean(product);
  const [state, formAction, isPending] = useActionState(
    isEdit ? updateProductAdminAction : createProductAdminAction,
    INITIAL_STATE,
  );

  const prefix = product ? `edit-${product.id}` : "create";

  return (
    <form action={formAction} className="space-y-4">
      {product && <input type="hidden" name="productId" value={product.id} />}

      {state.message && (
        <div
          role="status"
          className={`rounded-xl border-2 px-4 py-3 text-xs font-bold sm:text-sm ${
            state.ok
              ? "border-ok/60 bg-ok/10 text-ok"
              : "border-hot/60 bg-hot/10 text-hot"
          }`}
        >
          {state.message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-name`}
            className="block text-xs font-bold text-bone/85"
          >
            اسم العرض بالعربية <span className="text-hot">*</span>
          </label>
          <input
            id={`${prefix}-name`}
            name="name"
            type="text"
            required
            defaultValue={product?.name ?? ""}
            placeholder="مثال: شحن 1800 شدة PUBG Mobile UC"
            className="field min-h-11 w-full px-3.5 py-2 text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-slug`}
            className="block text-xs font-bold text-bone/85"
          >
            الرابط المختصر بالإنجليزية (Slug){" "}
            <span className="text-hot">*</span>
          </label>
          <input
            id={`${prefix}-slug`}
            name="slug"
            type="text"
            dir="ltr"
            required
            defaultValue={product?.slug ?? ""}
            placeholder="pubg-mobile-uc-1800"
            className="field min-h-11 w-full px-3.5 py-2 text-start font-mono text-base sm:text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-service`}
            className="block text-xs font-bold text-bone/85"
          >
            نوع الخدمة الرقمية <span className="text-hot">*</span>
          </label>
          <select
            id={`${prefix}-service`}
            name="serviceType"
            defaultValue={product?.serviceType ?? "topup"}
            className="field min-h-11 w-full px-3.5 py-2 text-base sm:text-sm"
          >
            {SERVICE_TYPES.map((st) => (
              <option key={st} value={st}>
                {SERVICE_LABELS[st]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-game`}
            className="block text-xs font-bold text-bone/85"
          >
            اسم اللعبة
          </label>
          <input
            id={`${prefix}-game`}
            name="gameTitle"
            type="text"
            dir="ltr"
            defaultValue={product?.gameTitle ?? ""}
            placeholder="PUBG Mobile / Fortnite / MLBB"
            className="field min-h-11 w-full px-3.5 py-2 text-start text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-platform`}
            className="block text-xs font-bold text-bone/85"
          >
            المنصة المدعومة <span className="text-hot">*</span>
          </label>
          <input
            id={`${prefix}-platform`}
            name="platform"
            type="text"
            dir="ltr"
            required
            defaultValue={product?.platform ?? "Android / iOS"}
            placeholder="Android / iOS أو PS5 / Xbox"
            className="field min-h-11 w-full px-3.5 py-2 text-start text-base sm:text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-price`}
            className="block text-xs font-bold text-bone/85"
          >
            السعر الأساسي (ريال سعودي SAR) <span className="text-hot">*</span>
          </label>
          <input
            id={`${prefix}-price`}
            name="priceSar"
            type="text"
            inputMode="decimal"
            dir="ltr"
            required
            defaultValue={
              product ? formatMinorToSarInput(product.priceMinor) : ""
            }
            placeholder="92.50"
            className="field min-h-11 w-full px-3.5 py-2 text-start font-mono text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-stock`}
            className="block text-xs font-bold text-bone/85"
          >
            المخزون المتاح <span className="text-hot">*</span>
          </label>
          <input
            id={`${prefix}-stock`}
            name="stock"
            type="number"
            min={0}
            step={1}
            dir="ltr"
            required
            defaultValue={product?.stock ?? 25}
            className="field min-h-11 w-full px-3.5 py-2 text-start font-mono text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-delivery`}
            className="block text-xs font-bold text-bone/85"
          >
            وصف سرعة التسليم <span className="text-hot">*</span>
          </label>
          <input
            id={`${prefix}-delivery`}
            name="deliveryLabel"
            type="text"
            required
            defaultValue={product?.deliveryLabel ?? "شحن فوري بمعرّف اللاعب"}
            className="field min-h-11 w-full px-3.5 py-2 text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-duration`}
            className="block text-xs font-bold text-bone/85"
          >
            مدة التأجير / الاشتراك (اختياري)
          </label>
          <input
            id={`${prefix}-duration`}
            name="rentalDuration"
            type="text"
            defaultValue={product?.rentalDuration ?? ""}
            placeholder="مثال: إيجار 7 أيام"
            className="field min-h-11 w-full px-3.5 py-2 text-base sm:text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-img`}
            className="block text-xs font-bold text-bone/85"
          >
            مسار صورة الملصق (اختياري)
          </label>
          <input
            id={`${prefix}-img`}
            name="imageUrl"
            type="text"
            dir="ltr"
            defaultValue={product?.imageUrl ?? "/products/pubg-uc-3850.svg"}
            placeholder="/products/pubg-uc-3850.svg"
            className="field min-h-11 w-full px-3.5 py-2 text-start font-mono text-base sm:text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={`${prefix}-banner`}
            className="block text-xs font-bold text-bone/85"
          >
            مسار لافتة الواجهة العريضة (اختياري)
          </label>
          <input
            id={`${prefix}-banner`}
            name="bannerUrl"
            type="text"
            dir="ltr"
            defaultValue={product?.bannerUrl ?? ""}
            placeholder="/hero/pubg-uc-hero.svg"
            className="field min-h-11 w-full px-3.5 py-2 text-start font-mono text-base sm:text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`${prefix}-desc`}
          className="block text-xs font-bold text-bone/85"
        >
          وصف العرض التفصيلي
        </label>
        <textarea
          id={`${prefix}-desc`}
          name="description"
          rows={2}
          defaultValue={product?.description ?? ""}
          placeholder="اشرح تفاصيل الباقة أو محتويات الحساب المستأجر وطريقة التفعيل…"
          className="field w-full px-3.5 py-2 text-base sm:text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex flex-wrap items-center gap-5 text-xs font-bold text-bone">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              name="active"
              defaultChecked={product ? product.active : true}
              className="h-4 w-4 accent-brand"
            />
            <span>معروض في المتجر (نشط)</span>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              name="featured"
              defaultChecked={product ? product.featured : false}
              className="h-4 w-4 accent-brand"
            />
            <span>مميز في واجهة البطل (Featured)</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="btn-primary min-h-11 px-6 py-2.5 text-lg"
        >
          {isPending
            ? "جارٍ الحفظ…"
            : isEdit
              ? "حفظ تعديلات العرض"
              : "إضافة العرض إلى المتجر"}
        </button>
      </div>
    </form>
  );
}
