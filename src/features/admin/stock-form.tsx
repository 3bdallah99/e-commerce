"use client";

import { useActionState, useState } from "react";
import { submitWithoutReset } from "@/lib/submit-without-reset";
import type { AdminMutationState } from "./action-result";
import { setProductStockAdminAction } from "./actions";

const INITIAL_STATE: AdminMutationState = {};

/** Changes a product's stock count from the list. */
export function StockForm({
  productId,
  productName,
  stock,
  low,
}: {
  productId: string;
  productName: string;
  stock: number;
  low: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    setProductStockAdminAction,
    INITIAL_STATE,
  );
  const [value, setValue] = useState(String(stock));
  const changed = value !== String(stock);

  return (
    <form
      action={formAction}
      onSubmit={submitWithoutReset(formAction)}
      className="flex items-center gap-1.5"
    >
      <input type="hidden" name="productId" value={productId} />
      <input
        name="stock"
        inputMode="numeric"
        dir="ltr"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={`مخزون ${productName}`}
        aria-invalid={state.ok === false}
        className={`adm-input !w-20 text-center ${low ? "!border-hot/60 !text-hot" : ""}`}
      />
      {changed && (
        <button type="submit" disabled={isPending} className="adm-btn">
          {isPending ? "…" : "حفظ"}
        </button>
      )}
      {changed && state.ok === false && (
        <span role="alert" className="text-xs text-hot">
          {state.message}
        </span>
      )}
    </form>
  );
}
