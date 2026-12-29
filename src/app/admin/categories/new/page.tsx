import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { NewCategoryView } from "@/features/admin/category-page-view";

export const metadata: Metadata = { title: "قسم جديد" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewCategoryView />
    </Suspense>
  );
}
