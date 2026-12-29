import type { Metadata } from "next";
import { Suspense } from "react";
import { getPublishedPage } from "@/features/appearance/queries";
import {
  StorePageSkeleton,
  StorePageView,
} from "@/features/appearance/store-page-view";
import { toPlainText } from "@/features/catalog/rich-text";

export async function generateMetadata({
  params,
}: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublishedPage(slug);
  if (!page) return { title: "الصفحة غير موجودة" };
  return {
    title: page.title,
    description: toPlainText(page.body).slice(0, 300),
  };
}

export default function Page({ params }: PageProps<"/pages/[slug]">) {
  return (
    <main>
      <Suspense fallback={<StorePageSkeleton />}>
        <StorePageView params={params} />
      </Suspense>
    </main>
  );
}
