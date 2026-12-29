import Link from "next/link";
import { CATEGORY_COLORS } from "@/features/catalog/categories";
import { CategoryIcon } from "@/features/catalog/category-icons";
import { PlusIcon } from "@/features/catalog/icons";
import { resolveAdminPageAccess } from "./auth";
import {
  moveCategoryAdminAction,
  setCategoryHiddenAdminAction,
} from "./category-actions";
import { listCategories } from "./category-queries";
import { ConfirmButton } from "./confirm-button";
import { MoveButtons } from "./move-buttons";

export function CategoryStatusTag({ hidden }: { hidden: boolean }) {
  return hidden ? (
    <span className="adm-tag bg-bone/10 text-bone/80">مخفي</span>
  ) : (
    <span className="adm-tag bg-ok/15 text-ok">ظاهر</span>
  );
}

export async function CategoriesView() {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const categories = await listCategories();

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">الأقسام</h1>
          <p className="adm-hint mt-1">
            يظهر ترتيبها هنا كما هو في المتجر، وأول ثلاثة تظهر في الشريط السفلي
            على الجوال.
          </p>
        </div>
        <Link href="/admin/categories/new" className="adm-btn-primary">
          <PlusIcon className="h-4 w-4" />
          <span>إضافة قسم</span>
        </Link>
      </div>

      {categories.length === 0 ? (
        <div className="adm-card p-8 text-center text-sm text-bone/70">
          لا توجد أقسام بعد. أضف قسماً لتبدأ بإضافة المنتجات إليه.
        </div>
      ) : (
        <ul className="adm-card divide-y divide-bone/8 overflow-hidden">
          {categories.map((category, index) => (
            <li
              key={category.slug}
              className="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-4 py-3 text-sm"
            >
              <MoveButtons
                action={moveCategoryAdminAction}
                slug={category.slug}
                name={category.name}
                first={index === 0}
                last={index === categories.length - 1}
              />
              <span
                aria-hidden="true"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${CATEGORY_COLORS[category.color].className}`}
              >
                <CategoryIcon name={category.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/categories/${category.slug}`}
                  className="block truncate font-semibold hover:text-lilac"
                >
                  {category.name}
                </Link>
                <Link
                  href={`/admin/products?category=${category.slug}`}
                  className="text-xs text-bone/60 hover:text-lilac hover:underline"
                >
                  المنتجات: {category.productCount}
                </Link>
              </div>
              <CategoryStatusTag hidden={category.hidden} />
              {/* A line of its own on phones, so names have room. */}
              <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
                <form action={setCategoryHiddenAdminAction}>
                  <input type="hidden" name="slug" value={category.slug} />
                  <input
                    type="hidden"
                    name="hidden"
                    value={String(!category.hidden)}
                  />
                  {category.hidden ? (
                    <button type="submit" className="adm-btn">
                      إظهار
                    </button>
                  ) : (
                    <ConfirmButton
                      label="إخفاء"
                      question="ستختفي منتجاته أيضاً ويتوقف بيعها."
                      confirmLabel="نعم، أخفِه"
                    />
                  )}
                </form>
                <Link
                  href={`/admin/categories/${category.slug}`}
                  aria-label={`تعديل ${category.name}`}
                  className="adm-btn"
                >
                  تعديل
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
