import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowBackIcon } from "@/features/catalog/icons";
import {
  duplicateProductAdminAction,
  setProductArchivedAdminAction,
} from "./actions";
import { resolveAdminPageAccess } from "./auth";
import { listCategories } from "./category-queries";
import { ConfirmButton } from "./confirm-button";
import type { RawSearchParams } from "./list-controls";
import {
  type EditorCategory,
  NewProductEditor,
  ProductEditor,
} from "./product-editor/product-editor";
import { ProductStatusTag } from "./products-view";
import { getProduct } from "./queries";

function BackLink() {
  return (
    <Link href="/admin/products" className="adm-btn">
      <ArrowBackIcon className="h-4 w-4" />
      <span>المنتجات</span>
    </Link>
  );
}

async function listEditorCategories(): Promise<EditorCategory[]> {
  const all = await listCategories();
  return all.map(
    ({ slug, name, hidden, saleKind, defaultFields, deliverySteps }) => ({
      slug,
      name,
      hidden,
      saleKind,
      defaultFields,
      deliverySteps,
    }),
  );
}

export async function NewProductView({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const [categories, { category }] = await Promise.all([
    listEditorCategories(),
    searchParams,
  ]);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <BackLink />
        <h1 className="text-xl font-bold">منتج جديد</h1>
      </div>
      {categories.length > 0 ? (
        <NewProductEditor
          categories={categories}
          initialCategory={typeof category === "string" ? category : undefined}
        />
      ) : (
        <div className="adm-card space-y-4 p-8 text-center text-sm">
          <p>كل منتج يحتاج إلى قسم، ولا توجد أقسام بعد.</p>
          <Link href="/admin/categories/new" className="adm-btn-primary">
            إضافة قسم
          </Link>
        </div>
      )}
    </>
  );
}

export async function EditProductView({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: RawSearchParams;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([
    getProduct(id),
    listEditorCategories(),
  ]);
  if (!product) notFound();
  const categoryHidden = categories.some(
    ({ slug, hidden }) => slug === product.serviceType && hidden,
  );

  const archived = product.archivedAt !== null;
  const notice = query.saved
    ? product.active
      ? categoryHidden
        ? "تم حفظ المنتج، لكن العملاء لا يرونه لأن قسمه مخفي."
        : "تم حفظ المنتج ونشره في المتجر."
      : "تم حفظ المنتج دون نشره. عاينه ثم انشره عندما يكون جاهزاً."
    : query.copied && !product.active
      ? "هذه نسخة جديدة مخفية. عدّلها ثم انشرها."
      : null;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <BackLink />
        <h1 className="min-w-0 text-xl font-bold">{product.name}</h1>
        <ProductStatusTag
          active={product.active}
          archived={archived}
          categoryHidden={categoryHidden}
        />
      </div>

      {notice && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-ok/40 bg-ok/10 px-4 py-3 text-sm font-semibold text-ok"
        >
          {notice}
        </p>
      )}

      <ProductEditor
        key={product.id}
        product={product}
        categories={categories}
      />

      <section
        aria-label="إجراءات أخرى"
        className="mt-6 flex flex-wrap items-center gap-3 border-t border-bone/12 pt-5"
      >
        <form action={duplicateProductAdminAction}>
          <input type="hidden" name="productId" value={product.id} />
          <button type="submit" className="adm-btn">
            نسخ إلى منتج جديد
          </button>
        </form>
        <form action={setProductArchivedAdminAction}>
          <input type="hidden" name="productId" value={product.id} />
          <input type="hidden" name="archived" value={String(!archived)} />
          {archived ? (
            <button type="submit" className="adm-btn">
              استعادة من الأرشيف
            </button>
          ) : (
            <ConfirmButton
              key="archive"
              label="أرشفة المنتج"
              question="سيختفي من المتجر، ويمكنك استعادته لاحقاً."
              confirmLabel="نعم، أرشفه"
            />
          )}
        </form>
      </section>
    </>
  );
}
