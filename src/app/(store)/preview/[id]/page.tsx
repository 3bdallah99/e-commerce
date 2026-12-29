import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductPreview } from "@/features/admin/product-preview";
import { ProductDetailSkeleton } from "@/features/catalog/skeletons";

export const metadata: Metadata = {
  title: "معاينة منتج",
  robots: { index: false, follow: false },
};

export default function PreviewPage({ params }: PageProps<"/preview/[id]">) {
  return (
    <main>
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductPreview params={params} />
      </Suspense>
    </main>
  );
}
