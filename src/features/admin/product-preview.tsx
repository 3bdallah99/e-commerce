import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidUuid } from "@/features/cart/cart-cookie";
import { ProductContent } from "@/features/catalog/product-detail";
import {
  getProductForPreview,
  listProductFields,
} from "@/features/catalog/queries";
import { getServerSession, isAdminRole } from "@/lib/auth";
import { PreviewFields } from "./preview-fields";

/** The product page as customers will see it, for the admin only. */
export async function ProductPreview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getServerSession()]);
  // Everyone else gets "not found", so hidden products stay unknown.
  if (!session || !isAdminRole(session.user.role) || !isValidUuid(id)) {
    notFound();
  }

  const [product, fieldsByProduct] = await Promise.all([
    getProductForPreview(id),
    listProductFields([id]),
  ]);
  if (!product) notFound();

  return (
    <>
      <div className="bg-tag px-4 py-2.5 text-ink">
        <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-sm font-bold">
          <span>هذه معاينة لآخر نسخة محفوظة، ولا يراها غيرك.</span>
          <Link href={`/admin/products/${product.id}`} className="underline">
            العودة إلى التعديل
          </Link>
        </p>
      </div>
      <ProductContent product={product} preview />
      <PreviewFields fields={fieldsByProduct.get(id) ?? []} />
    </>
  );
}
