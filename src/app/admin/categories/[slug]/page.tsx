import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { EditCategoryView } from "@/features/admin/category-page-view";

export const metadata: Metadata = { title: "تعديل قسم" };

export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/categories/[slug]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditCategoryView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
