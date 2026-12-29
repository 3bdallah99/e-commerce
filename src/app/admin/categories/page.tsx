import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { CategoriesView } from "@/features/admin/categories-view";

export const metadata: Metadata = { title: "الأقسام" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <CategoriesView />
    </Suspense>
  );
}
