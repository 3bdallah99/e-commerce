import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { EditMessageView } from "@/features/admin/order-settings/views";

export const metadata: Metadata = { title: "تعديل رسالة" };

export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/orders/messages/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditMessageView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
