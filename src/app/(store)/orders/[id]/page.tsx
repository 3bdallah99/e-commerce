import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderSkeleton, OrderView } from "@/features/orders/order-view";

export const metadata: Metadata = {
  title: "تفاصيل الطلب",
  description: "متابعة حالة طلبك الرقمي وتفاصيل الباقات المحجوزة.",
};

export default function OrderPage({ params }: PageProps<"/orders/[id]">) {
  return (
    <main>
      <Suspense fallback={<OrderSkeleton />}>
        <OrderView params={params} />
      </Suspense>
    </main>
  );
}
