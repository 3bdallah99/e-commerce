import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductDetail } from "@/features/catalog/product-detail";
import { getActiveProductBySlug } from "@/features/catalog/queries";
import { toPlainText } from "@/features/catalog/rich-text";
import { ProductDetailSkeleton } from "@/features/catalog/skeletons";

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);

  if (!product) {
    return {
      title: "المنتج غير موجود",
    };
  }

  return {
    title: product.name,
    description: toPlainText(product.description).slice(0, 300) || product.name,
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <main>
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetail params={params} />
      </Suspense>
    </main>
  );
}
