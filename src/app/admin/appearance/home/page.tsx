import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { HomeView } from "@/features/admin/appearance/views";

export const metadata: Metadata = { title: "الصفحة الرئيسية" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <HomeView />
    </Suspense>
  );
}
