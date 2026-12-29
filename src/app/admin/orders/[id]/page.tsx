import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { OrderDetailView } from "@/features/admin/order-detail-view";

export const metadata: Metadata = { title: "طلب" };

export default function Page({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <OrderDetailView params={params} />
    </Suspense>
  );
}
