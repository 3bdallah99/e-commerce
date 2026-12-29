import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryHref } from "@/features/catalog/categories";
import { ArrowBackIcon } from "@/features/catalog/icons";
import { resolveAdminPageAccess } from "./auth";
import { CategoryStatusTag } from "./categories-view";
import { deleteCategoryAdminAction } from "./category-actions";
import { CategoryEditor, NewCategoryEditor } from "./category-editor";
import { getCategory } from "./category-queries";
import { ConfirmButton } from "./confirm-button";
import type { RawSearchParams } from "./list-controls";

function BackLink() {
  return (
    <Link href="/admin/categories" className="adm-btn">
      <ArrowBackIcon className="h-4 w-4" />
      <span>الأقسام</span>
    </Link>
  );
}

export async function NewCategoryView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <BackLink />
        <h1 className="text-xl font-bold">قسم جديد</h1>
      </div>
      <NewCategoryEditor />
    </>
  );
}

export async function EditCategoryView({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: RawSearchParams;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const category = await getCategory(slug);
  if (!category) notFound();
  const { productCount, ...values } = category;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <BackLink />
        <h1 className="min-w-0 text-xl font-bold">{category.name}</h1>
        <CategoryStatusTag hidden={category.hidden} />
        {!category.hidden && (
          <Link
            href={getCategoryHref(category.slug)}
            className="text-sm font-bold text-lilac hover:underline"
          >
            عرضه في المتجر
          </Link>
        )}
      </div>

      {query.saved && productCount === 0 && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-ok/40 bg-ok/10 px-4 py-3 text-sm font-semibold text-ok"
        >
          تمت إضافة القسم.{" "}
          <Link
            href={`/admin/products/new?category=${category.slug}`}
            className="underline"
          >
            أضف منتجاً إليه
          </Link>
        </p>
      )}

      <CategoryEditor key={category.slug} category={values} />

      <section
        aria-label="حذف القسم"
        className="mt-6 border-t border-bone/12 pt-5"
      >
        {productCount === 0 ? (
          <form action={deleteCategoryAdminAction}>
            <input type="hidden" name="slug" value={category.slug} />
            <ConfirmButton
              label="حذف القسم"
              question="لا يمكن التراجع عن الحذف."
              confirmLabel="نعم، احذفه"
            />
          </form>
        ) : (
          <p className="adm-hint">
            لا يمكن حذف القسم لأن فيه{" "}
            <Link
              href={`/admin/products?category=${category.slug}`}
              className="font-bold text-lilac hover:underline"
            >
              منتجات (عددها {productCount}، بما فيها المؤرشفة)
            </Link>
            . انقلها إلى قسم آخر أولاً، أو أخفِ القسم.
          </p>
        )}
      </section>
    </>
  );
}
