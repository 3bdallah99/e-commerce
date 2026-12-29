import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { MessagesView } from "@/features/admin/order-settings/views";

export const metadata: Metadata = { title: "رسائل التسليم" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <MessagesView />
    </Suspense>
  );
}
