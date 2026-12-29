import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { NewStorePageView } from "@/features/admin/appearance/pages-view";

export const metadata: Metadata = { title: "صفحة جديدة" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewStorePageView />
    </Suspense>
  );
}
