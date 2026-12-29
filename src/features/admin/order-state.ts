/**
 * An order has a payment status and a delivery status. The admin sees the two
 * as one state that says what to do next.
 */
export const ORDER_STATES = {
  ready: { label: "جاهز للتنفيذ", tone: "bg-tag/15 text-tag" },
  processing: { label: "جارٍ التنفيذ", tone: "bg-brand/35 text-lilac" },
  issue: { label: "يحتاج مراجعة", tone: "bg-hot/15 text-hot" },
  unpaid: { label: "بانتظار الدفع", tone: "bg-bone/10 text-bone/80" },
  done: { label: "تم التسليم", tone: "bg-ok/15 text-ok" },
  cancelled: { label: "ملغي", tone: "bg-bone/5 text-bone/55" },
} as const;

export type OrderState = keyof typeof ORDER_STATES;

export function getOrderState(
  status: string,
  fulfillmentStatus: string,
): OrderState {
  if (status === "cancelled") return "cancelled";
  if (fulfillmentStatus === "issue") return "issue";
  if (status !== "paid") return "unpaid";
  if (fulfillmentStatus === "fulfilled") return "done";
  return fulfillmentStatus === "processing" ? "processing" : "ready";
}

export const ORDER_FILTERS = {
  todo: { label: "تحتاج إليك", states: ["ready", "processing", "issue"] },
  issue: { label: "تحتاج مراجعة", states: ["issue"] },
  unpaid: { label: "بانتظار الدفع", states: ["unpaid"] },
  done: { label: "مكتملة", states: ["done"] },
  cancelled: { label: "ملغاة", states: ["cancelled"] },
  all: { label: "الكل", states: Object.keys(ORDER_STATES) as OrderState[] },
} as const satisfies Record<
  string,
  { label: string; states: readonly OrderState[] }
>;

export type OrderFilter = keyof typeof ORDER_FILTERS;

export function parseOrderFilter(raw: unknown): OrderFilter {
  return typeof raw === "string" && Object.hasOwn(ORDER_FILTERS, raw)
    ? (raw as OrderFilter)
    : "todo";
}

type PickedStatus = "fulfilled" | "processing" | "issue";

/** From the most urgent to the most finished. */
const LEAST_FINISHED: readonly PickedStatus[] = [
  "issue",
  "processing",
  "fulfilled",
];

/**
 * The delivery status of a whole order after ready messages were picked for
 * its products, by item id. The least finished product decides. One without a
 * message is still open, and stays under review if the order was.
 */
export function statusAfterMessages(
  itemIds: readonly string[],
  picked: Readonly<Record<string, PickedStatus>>,
  savedStatus: string,
): PickedStatus {
  const statuses = itemIds.map(
    (id) => picked[id] ?? (savedStatus === "issue" ? "issue" : "processing"),
  );
  return (
    LEAST_FINISHED.find((status) => statuses.includes(status)) ?? "processing"
  );
}
