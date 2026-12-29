import { Suspense } from "react";
import { ProductList } from "@/features/catalog/product-list";
import { CatalogSkeleton } from "@/features/catalog/skeletons";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <Suspense fallback={<CatalogSkeleton />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
