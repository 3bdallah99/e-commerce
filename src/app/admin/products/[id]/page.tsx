import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { EditProductView } from "@/features/admin/product-page-view";

export const metadata: Metadata = { title: "تعديل منتج" };

export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditProductView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
