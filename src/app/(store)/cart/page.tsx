import type { Metadata } from "next";
import { Suspense } from "react";
import { CartSkeleton, CartView } from "@/features/cart/cart-view";

export const metadata: Metadata = {
  title: "سلة المشتريات",
  description:
    "راجع باقات شحن الألعاب والألعاب الرقمية والحسابات المستأجرة في سلتك.",
};

export default function CartPage() {
  return (
    <main>
      <Suspense fallback={<CartSkeleton />}>
        <CartView />
      </Suspense>
    </main>
  );
}
