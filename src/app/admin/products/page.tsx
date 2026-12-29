import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { ProductsView } from "@/features/admin/products-view";

export const metadata: Metadata = { title: "المنتجات" };

export default function Page({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProductsView searchParams={searchParams} />
    </Suspense>
  );
}
