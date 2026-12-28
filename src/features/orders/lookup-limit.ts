import { allowAttempt, getClientIp, refundAttempt } from "@/lib/rate-limit";

/** Stops guessing an order number for a known email, or the other way round. */
export async function allowOrderLookup(input: {
  orderNumber: string;
  customerEmail: string;
}) {
  return allowAttempt([
    { name: "order-lookup:ip", subject: await getClientIp(), max: 50 },
    { name: "order-lookup:email", subject: input.customerEmail, max: 20 },
    { name: "order-lookup:number", subject: input.orderNumber, max: 20 },
  ]);
}

/** Gives back the attempt of a valid lookup so owners do not lock themselves out. */
export async function refundOrderLookup(input: {
  orderNumber: string;
  customerEmail: string;
}) {
  await Promise.all([
    refundAttempt("order-lookup:email", input.customerEmail),
    refundAttempt("order-lookup:number", input.orderNumber),
  ]);
}
