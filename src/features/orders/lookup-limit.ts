import { allowAttempt, getClientIp } from "@/lib/rate-limit";

/** Stops guessing an order number for a known email, or the other way round. */
export async function allowOrderLookup(input: {
  orderNumber: string;
  customerEmail: string;
}) {
  return allowAttempt([
    { name: "order-lookup:email", subject: input.customerEmail, max: 20 },
    { name: "order-lookup:number", subject: input.orderNumber, max: 20 },
    { name: "order-lookup:ip", subject: await getClientIp(), max: 50 },
  ]);
}
