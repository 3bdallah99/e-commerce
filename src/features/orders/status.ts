export const ORDER_STATUS_CONFIG: Record<
  string,
  { badge: string; title: string; detail: string; stampStyle: string }
> = {
  pending_payment: {
    badge: "بانتظار تأكيد الدفع",
    title: "تم تسجيل طلبك وحجز الباقات بنجاح",
    detail:
      "حُفظت العملة والأسعار وحُجز المخزون لطلبك. يتم التسليم الرقمي تلقائياً فور تأكيد عملية السداد عبر بوابة الدفع الإلكتروني.",
    stampStyle: "bg-tag text-ink",
  },
  paid: {
    badge: "مؤكد ومدفوع",
    title: "تم تأكيد الدفع — طلبك جاهز للتسليم الفوري",
    detail:
      "تم التحقق من عملية الدفع بنجاح، وتُرسل الأكواد وتفاصيل التفعيل إلى بريدك الإلكتروني.",
    stampStyle: "bg-ok text-ink",
  },
  cancelled: {
    badge: "ملغي",
    title: "تم إلغاء هذا الطلب",
    detail: "لم تكتمل عملية الدفع لهذا الطلب أو تم إلغاؤه.",
    stampStyle: "bg-hot text-bone",
  },
};

export function getOrderStatusInfo(status: string) {
  return ORDER_STATUS_CONFIG[status] ?? ORDER_STATUS_CONFIG.pending_payment;
}

export function formatOrderArabicDate(date: Date) {
  return new Intl.DateTimeFormat("ar-u-nu-latn", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
