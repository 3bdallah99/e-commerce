"use client";

import { customerNotice } from "./customer-notice";

/** Opens WhatsApp with a ready message. The admin is the one who sends it. */
export function NotifyCustomer({
  orderId,
  whatsapp,
  unsaved,
  ...notice
}: {
  orderId: string;
  /** Null when there is no number that WhatsApp can open. */
  whatsapp: string | null;
  /** The customer would read the old message. */
  unsaved: boolean;
} & Omit<Parameters<typeof customerNotice>[0], "url">) {
  if (!whatsapp) {
    return (
      <p className="adm-hint">
        لا يوجد رقم واتساب صالح لهذا العميل. أبلغه بالبريد إن احتاج إلى ذلك.
      </p>
    );
  }

  function open() {
    // The address the admin uses now is the one customers can open too.
    const url = `${window.location.origin}/orders/${orderId}`;
    const text = encodeURIComponent(customerNotice({ ...notice, url }));
    window.open(
      `https://wa.me/${whatsapp}?text=${text}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <button
        type="button"
        onClick={open}
        disabled={unsaved}
        className="adm-btn"
      >
        بلّغه على واتساب
      </button>
      <p className="adm-hint">
        {unsaved
          ? "احفظ أولاً، ثم أبلغ العميل."
          : "تُفتح رسالة فيها رابط الطلب دون الكود، وأنت من يرسلها."}
      </p>
    </div>
  );
}
