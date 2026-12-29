export const ORDER_STATUS_CONFIG: Record<
  string,
  { badge: string; title: string; detail: string; stampStyle: string }
> = {
  pending_payment: {
    badge: "بانتظار تأكيد الدفع",
    title: "تم تسجيل طلبك وحجز الباقات بنجاح",
    detail:
      "حُفظت العملة والأسعار وحُجز المخزون لطلبك. نبدأ التسليم الرقمي بعد تأكيد عملية الدفع.",
    stampStyle: "bg-tag text-ink",
  },
  paid: {
    badge: "مؤكد ومدفوع",
    title: "تم تأكيد الدفع — طلبك جاهز للتسليم الفوري",
    detail:
      "تم التحقق من عملية الدفع بنجاح، وستظهر الأكواد وتفاصيل التفعيل في هذه الصفحة.",
    stampStyle: "bg-ok text-ink",
  },
  cancelled: {
    badge: "ملغي",
    title: "تم إلغاء هذا الطلب",
    detail: "لم تكتمل عملية الدفع لهذا الطلب أو تم إلغاؤه.",
    stampStyle: "bg-hot text-bone",
  },
};

export const FULFILLMENT_STATUS_KEYS = [
  "pending",
  "processing",
  "fulfilled",
  "issue",
] as const;

export type FulfillmentStatusKey = (typeof FULFILLMENT_STATUS_KEYS)[number];

export const FULFILLMENT_STATUS_CONFIG: Record<
  FulfillmentStatusKey,
  { badge: string; stampStyle: string }
> = {
  pending: {
    badge: "بانتظار التنفيذ",
    stampStyle: "bg-ink-3 text-bone",
  },
  processing: {
    badge: "جارٍ الشحن والتجهيز",
    stampStyle: "bg-lilac text-ink",
  },
  fulfilled: {
    badge: "تم التسليم والتفعيل",
    stampStyle: "bg-ok text-ink",
  },
  issue: {
    badge: "يحتاج إلى مراجعة البيانات",
    stampStyle: "bg-hot text-bone",
  },
};

/**
 * The delivery statuses an admin may set. Nothing is delivered before payment
 * is confirmed, and a cancelled order can no longer change.
 */
export function allowedFulfillmentStatuses(
  orderStatus: string,
): readonly FulfillmentStatusKey[] {
  if (orderStatus === "paid") return FULFILLMENT_STATUS_KEYS;
  if (orderStatus === "pending_payment") return ["pending", "issue"];
  return [];
}

export function isFulfillmentStatus(
  value: string,
): value is FulfillmentStatusKey {
  return (FULFILLMENT_STATUS_KEYS as readonly string[]).includes(value);
}

export function getOrderStatusInfo(status: string) {
  return ORDER_STATUS_CONFIG[status] ?? ORDER_STATUS_CONFIG.pending_payment;
}

export function getFulfillmentStatusInfo(status: string) {
  return isFulfillmentStatus(status)
    ? FULFILLMENT_STATUS_CONFIG[status]
    : FULFILLMENT_STATUS_CONFIG.pending;
}

export function formatOrderArabicDate(date: Date) {
  return new Intl.DateTimeFormat("ar-u-nu-latn", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
