import type { Metadata } from "next";
import { Suspense } from "react";
import {
  CheckoutSkeleton,
  CheckoutView,
} from "@/features/checkout/checkout-view";

export const metadata: Metadata = {
  title: "إتمام الطلب",
  description: "أدخل بيانات الاستلام الرقمي وأكمل طلبك بأمان بعملتك المحلية.",
};

export default function CheckoutPage() {
  return (
    <main>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutView />
      </Suspense>
    </main>
  );
}
