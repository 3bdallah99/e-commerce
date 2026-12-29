import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { StorePagesView } from "@/features/admin/appearance/pages-view";

export const metadata: Metadata = { title: "الصفحات" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <StorePagesView />
    </Suspense>
  );
}
