import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/features/admin/admin-shell";
import { EditStorePageView } from "@/features/admin/appearance/pages-view";

export const metadata: Metadata = { title: "تعديل صفحة" };

export default function Page({
  params,
  searchParams,
}: PageProps<"/admin/appearance/pages/[slug]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditStorePageView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
