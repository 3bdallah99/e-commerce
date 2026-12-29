import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { TickerView } from "@/features/admin/appearance/views";

export const metadata: Metadata = { title: "الشريط المتحرك" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <TickerView />
    </Suspense>
  );
}
