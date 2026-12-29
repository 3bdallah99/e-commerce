"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addToCart } from "@/features/cart/actions";
import { type Currency, formatMoney } from "@/lib/money";
import {
  ArrowForwardIcon,
  BoltIcon,
  CheckCircleIcon,
  LinkCopyIcon,
  ShoppingBagIcon,
} from "./icons";

const MAX_ORDER_PREVIEW = 10;

export function ProductActionsPanel({
  productId,
  ctaLabel,
  deliveryLabel,
  rentalDuration,
  stock,
  convertedUnitMinor,
  currency,
  preview = false,
}: {
  productId: string;
  ctaLabel: string;
  deliveryLabel: string;
  rentalDuration: string | null;
  stock: number;
  convertedUnitMinor: number;
  currency: Currency;
  /** Shows the panel without selling, for a product that is not out yet. */
  preview?: boolean;
}) {
  const maxQty = Math.max(1, Math.min(stock, MAX_ORDER_PREVIEW));
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const outOfStock = stock <= 0;
  const unitDisplay = formatMoney(convertedUnitMinor, currency);
  const totalDisplay = formatMoney(convertedUnitMinor * quantity, currency);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  function handleAddToCart() {
    startTransition(async () => {
      const result = await addToCart(productId, quantity);
      setFeedback({ ok: result.ok, message: result.message });
    });
  }

  return (
    <div className="panel panel-raised space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="block text-xs font-semibold text-bone/60">
            {rentalDuration ? `السعر (${rentalDuration})` : "السعر"}
          </span>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="price-tag px-4 text-3xl sm:text-4xl">
              {quantity > 1 ? totalDisplay : unitDisplay}
            </span>
            {quantity > 1 && (
              <span className="text-xs text-bone/60">
                ({unitDisplay} للواحدة)
              </span>
            )}
          </div>
        </div>

        {!outOfStock && (
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-bone/70">الكمية</span>
            <div className="inline-flex items-center rounded-lg border-2 border-bone/25">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || isPending}
                aria-label="تقليل الكمية"
                className="inline-flex h-10 w-10 items-center justify-center font-display text-xl text-bone transition-colors hover:text-lilac disabled:cursor-not-allowed disabled:opacity-30"
              >
                −
              </button>
              <span className="min-w-8 text-center font-display text-lg text-bone">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                disabled={quantity >= maxQty || isPending}
                aria-label="زيادة الكمية"
                className="inline-flex h-10 w-10 items-center justify-center font-display text-xl text-bone transition-colors hover:text-lilac disabled:cursor-not-allowed disabled:opacity-30"
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        {outOfStock ? (
          <button
            type="button"
            disabled
            className="min-h-12 flex-1 cursor-not-allowed rounded-lg border-2 border-hot/60 px-5 py-3 font-display text-lg text-hot"
          >
            نفدت الكمية حالياً
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isPending || preview}
            className="btn-primary min-h-12 flex-1 px-6 py-3 text-xl"
          >
            <BoltIcon className="h-5 w-5" />
            <span>{isPending ? "جارٍ الإضافة…" : ctaLabel}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleCopyLink}
          disabled={preview}
          className="btn-ghost min-h-12 px-5 py-3 text-base"
        >
          {copied ? (
            <>
              <CheckCircleIcon className="h-4 w-4 text-ok" />
              <span className="text-ok">تم النسخ</span>
            </>
          ) : (
            <>
              <LinkCopyIcon className="h-4 w-4" />
              <span>مشاركة</span>
            </>
          )}
        </button>
      </div>

      <p className="flex items-center gap-2 text-xs text-bone/60">
        <span className="h-2 w-2 rounded-full bg-ok" />
        <span>
          {deliveryLabel && `${deliveryLabel} • `}دعم مباشر عند أي استفسار
        </span>
      </p>

      {feedback && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 px-4 py-3 text-sm ${
            feedback.ok
              ? "border-ok/60 bg-ok/10 text-bone"
              : "border-hot/60 bg-hot/10 text-hot"
          }`}
        >
          <p className="flex items-center gap-2 font-bold">
            {feedback.ok && (
              <CheckCircleIcon className="h-4 w-4 shrink-0 text-ok" />
            )}
            <span>{feedback.message}</span>
          </p>

          {feedback.ok && (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/cart"
                className="btn-ghost min-h-9 px-3 py-1.5 text-sm"
              >
                <ShoppingBagIcon className="h-3.5 w-3.5" />
                <span>السلة</span>
              </Link>
              <Link
                href="/checkout"
                className="btn-brand min-h-9 px-3.5 py-1.5 text-sm"
              >
                <span>إتمام الطلب</span>
                <ArrowForwardIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
