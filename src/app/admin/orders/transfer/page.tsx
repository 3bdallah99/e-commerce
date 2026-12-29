import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { TransferView } from "@/features/admin/order-settings/views";

export const metadata: Metadata = { title: "الدفع بالتحويل" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <TransferView />
    </Suspense>
  );
}
