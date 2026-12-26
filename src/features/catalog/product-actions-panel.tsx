"use client";

import { useState } from "react";
import { type Currency, formatMoney } from "@/lib/money";
import { getServiceCtaLabel } from "./categories";
import { BoltIcon, CheckCircleIcon, LinkCopyIcon } from "./icons";

const MAX_ORDER_PREVIEW = 10;

export function ProductActionsPanel({
  serviceType,
  deliveryLabel,
  rentalDuration,
  stock,
  convertedUnitMinor,
  currency,
}: {
  serviceType: string;
  deliveryLabel: string;
  rentalDuration: string | null;
  stock: number;
  convertedUnitMinor: number;
  currency: Currency;
}) {
  const maxQty = Math.max(1, Math.min(stock, MAX_ORDER_PREVIEW));
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);
  const [cartNoticeVisible, setCartNoticeVisible] = useState(false);

  const outOfStock = stock <= 0;
  const unitDisplay = formatMoney(convertedUnitMinor, currency);
  const totalDisplay = formatMoney(convertedUnitMinor * quantity, currency);
  const ctaLabel = getServiceCtaLabel(serviceType);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-5 rounded-3xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-2xl">
      {/* Unified Price + Quantity Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="block text-xs font-medium text-slate-400">
            {rentalDuration ? `سعر الباقة (${rentalDuration})` : "سعر الباقة"}
          </span>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              {quantity > 1 ? totalDisplay : unitDisplay}
            </span>
            {quantity > 1 && (
              <span className="text-xs text-slate-400">
                ({unitDisplay} للواحدة)
              </span>
            )}
          </div>
        </div>

        {!outOfStock && (
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-slate-400">الكمية</span>
            <div className="inline-flex items-center rounded-xl border border-white/10 bg-black/50 p-0.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                aria-label="تقليل الكمية"
                className="rounded-lg px-3 py-1 font-mono text-sm font-bold text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
              >
                -
              </button>
              <span className="min-w-8 text-center font-mono text-sm font-bold text-white">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty}
                aria-label="زيادة الكمية"
                className="rounded-lg px-3 py-1 font-mono text-sm font-bold text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Buttons */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {outOfStock ? (
          <button
            type="button"
            disabled
            className="flex-1 cursor-not-allowed rounded-2xl border border-rose-500/30 bg-rose-500/10 px-6 py-4 text-sm font-bold text-rose-200"
          >
            نفدت الكمية حالياً — تتوفر دفعة جديدة قريباً
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCartNoticeVisible(true)}
            className="inline-flex flex-1 items-center justify-center gap-2.5 rounded-2xl bg-blue-600 px-6 py-4 text-sm font-extrabold text-white shadow-[0_12px_32px_-8px_rgba(37,99,235,0.65)] transition-all hover:bg-blue-500 hover:shadow-[0_16px_38px_-8px_rgba(59,130,246,0.75)]"
          >
            <BoltIcon className="h-4 w-4" />
            <span>{ctaLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4 text-xs font-bold text-slate-200 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
        >
          {copied ? (
            <>
              <CheckCircleIcon className="h-4 w-4 text-emerald-400" />
              <span className="text-emerald-300">تم نسخ الرابط</span>
            </>
          ) : (
            <>
              <LinkCopyIcon className="h-4 w-4 text-slate-300" />
              <span>مشاركة العرض</span>
            </>
          )}
        </button>
      </div>

      {/* Instant delivery note */}
      <p className="flex items-center gap-2 text-xs text-slate-400">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        <span>{deliveryLabel} • دعم فني مباشر في حال وجود أي استفسار</span>
      </p>

      {cartNoticeVisible && (
        <p
          role="status"
          className="rounded-2xl border border-blue-400/30 bg-blue-950/40 px-4 py-3 text-xs leading-relaxed text-blue-100"
        >
          سيتم تفعيل سلة المشتريات وبوابة الدفع الإلكتروني في التحديث القادم —
          يمكنك حفظ رابط العرض الآن ومشاركته.
        </p>
      )}
    </div>
  );
}
