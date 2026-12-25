import { Suspense } from "react";
import { ProductList } from "@/features/catalog/product-list";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-4xl p-8">
      <h1 className="mb-6 text-2xl font-semibold">المنتجات</h1>
      <Suspense fallback={<p>جارٍ تحميل المنتجات…</p>}>
        <ProductList />
      </Suspense>
    </main>
  );
}
