import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { FooterView } from "@/features/admin/appearance/views";

export const metadata: Metadata = { title: "آخر الصفحة" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <FooterView />
    </Suspense>
  );
}
