import type { OrderState } from "./order-state";

/** What happened to the order, for a message outside the store. */
const NEWS: Record<Exclude<OrderState, "cancelled">, string> = {
  done: "طلبك جاهز. تجد تفاصيل التسليم في صفحة الطلب:",
  processing: "بدأنا تنفيذ طلبك. تابعه من هنا:",
  ready: "وصلنا المبلغ وسنبدأ تنفيذ طلبك. تابعه من هنا:",
  issue: "نحتاج إلى مراجعة بيانات طلبك. التفاصيل في صفحة الطلب:",
  unpaid: "طلبك محجوز وبانتظار الدفع. تفاصيل الطلب هنا:",
};

/**
 * The WhatsApp message that tells a customer to open their order. It never has
 * the code or the account in it: those stay behind the order page's check.
 */
export function customerNotice({
  state,
  customerName,
  orderNumber,
  storeName,
  url,
}: {
  state: keyof typeof NEWS;
  customerName: string;
  orderNumber: string;
  storeName: string;
  url: string;
}): string {
  return [
    `مرحباً ${customerName}،`,
    `معك ${storeName} بخصوص الطلب ${orderNumber}.`,
    NEWS[state],
    url,
  ].join("\n");
}
