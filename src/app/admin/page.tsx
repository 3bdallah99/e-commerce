import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { OrdersView } from "@/features/admin/orders-view";

export const metadata: Metadata = {
  // A layout's title template does not reach the page beside it.
  title: { absolute: "الطلبات | إدارة المتجر" },
};

export default function Page({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <OrdersView searchParams={searchParams} />
    </Suspense>
  );
}
