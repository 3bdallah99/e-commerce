import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { DetailsView } from "@/features/admin/order-settings/views";

export const metadata: Metadata = { title: "بيانات العميل" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DetailsView />
    </Suspense>
  );
}
