import type { Metadata } from "next";
import { Suspense } from "react";
import {
  OrdersHubSkeleton,
  OrdersHubView,
} from "@/features/orders/orders-hub-view";

export const metadata: Metadata = {
  title: "متابعة الطلبات",
  description:
    "تابع حالة طلبات شحن العملات والألعاب الرقمية والحسابات المستأجرة في بلاي فولت.",
};

export default function OrdersPage() {
  return (
    <main>
      <Suspense fallback={<OrdersHubSkeleton />}>
        <OrdersHubView />
      </Suspense>
    </main>
  );
}
