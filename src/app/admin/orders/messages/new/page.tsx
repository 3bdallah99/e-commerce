import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { NewMessageView } from "@/features/admin/order-settings/views";

export const metadata: Metadata = { title: "رسالة جديدة" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewMessageView />
    </Suspense>
  );
}
