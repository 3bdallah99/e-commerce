import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { NewProductView } from "@/features/admin/product-page-view";

export const metadata: Metadata = { title: "منتج جديد" };

export default function Page({
  searchParams,
}: PageProps<"/admin/products/new">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <NewProductView searchParams={searchParams} />
    </Suspense>
  );
}
