import Link from "next/link";
import { BidiText } from "@/features/catalog/bidi-text";
import { PlusIcon } from "@/features/catalog/icons";
import { BASE_CURRENCY, formatMoney } from "@/lib/money";
import { resolveAdminPageAccess } from "./auth";
import { getCategory } from "./category-queries";
import {
  Pager,
  parseListParams,
  type RawSearchParams,
  SearchForm,
  SearchNotice,
} from "./list-controls";
import {
  LOW_STOCK,
  listProducts,
  PRODUCT_FILTERS,
  type ProductFilter,
  parseProductFilter,
} from "./queries";
import { StockForm } from "./stock-form";

const COLUMNS =
  "md:grid md:grid-cols-[1fr_7rem_11rem_6rem_4.5rem] md:items-center md:gap-3";

export function ProductStatusTag({
  active,
  archived,
  categoryHidden,
}: {
  active: boolean;
  archived: boolean;
  categoryHidden: boolean;
}) {
  if (archived) {
    return <span className="adm-tag bg-bone/5 text-bone/55">مؤرشف</span>;
  }
  if (active && categoryHidden) {
    return <span className="adm-tag bg-tag/15 text-tag">قسمه مخفي</span>;
  }
  return active ? (
    <span className="adm-tag bg-ok/15 text-ok">ظاهر</span>
  ) : (
    <span className="adm-tag bg-bone/10 text-bone/80">مخفي</span>
  );
}

export async function ProductsView({
  searchParams,
}: {
  searchParams: RawSearchParams;
}) {
  const access = await resolveAdminPageAccess();
  if (access.kind === "forbidden") return null;

  const params = await searchParams;
  const { q, page } = parseListParams(params);
  const filter = parseProductFilter(params.filter);
  const category =
    !q && typeof params.category === "string"
      ? await getCategory(params.category)
      : null;
  const { products, hasNext } = await listProducts({
    filter,
    category: category?.slug,
    q,
    page,
  });
  const listParams = (key: ProductFilter): Record<string, string> => ({
    filter: key,
    ...(category && { category: category.slug }),
  });

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">المنتجات</h1>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <SearchForm
            action="/admin/products"
            q={q}
            label="اسم المنتج أو اللعبة"
          />
          <Link href="/admin/products/new" className="adm-btn-primary">
            <PlusIcon className="h-4 w-4" />
            <span>إضافة منتج</span>
          </Link>
        </div>
      </div>

      {category && (
        <p className="mb-4 flex flex-wrap items-center gap-3 text-sm text-bone/75">
          <span>
            منتجات قسم «
            <bdi className="font-bold text-bone">{category.name}</bdi>»
          </span>
          <Link
            href="/admin/products"
            className="font-bold text-lilac hover:underline"
          >
            عرض كل المنتجات
          </Link>
        </p>
      )}

      {q ? (
        <SearchNotice q={q} href="/admin/products" />
      ) : (
        <nav aria-label="تصفية المنتجات" className="mb-4 flex flex-wrap gap-2">
          {(Object.keys(PRODUCT_FILTERS) as ProductFilter[]).map((key) => (
            <Link
              key={key}
              href={`/admin/products?${new URLSearchParams(listParams(key))}`}
              aria-current={key === filter ? "true" : undefined}
              className="adm-btn"
            >
              {PRODUCT_FILTERS[key]}
            </Link>
          ))}
        </nav>
      )}

      {products.length === 0 ? (
        <div className="adm-card p-8 text-center text-sm text-bone/70">
          {q ? "لا توجد منتجات مطابقة." : "لا توجد منتجات هنا."}
        </div>
      ) : (
        <div className="adm-card overflow-hidden">
          <div
            aria-hidden="true"
            className={`hidden border-b border-bone/12 px-4 py-2.5 text-xs text-bone/60 ${COLUMNS}`}
          >
            <span>المنتج</span>
            <span>السعر</span>
            <span>المخزون</span>
            <span>الحالة</span>
            <span />
          </div>
          <ul className="divide-y divide-bone/8">
            {products.map((product) => (
              <li
                key={product.id}
                className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-4 py-3 text-sm ${COLUMNS}`}
              >
                <Link
                  href={`/admin/products/${product.id}`}
                  className="flex w-full min-w-0 items-center gap-3 hover:text-lilac md:w-auto"
                >
                  <span className="h-12 w-10 shrink-0 overflow-hidden rounded bg-ink-3">
                    {product.imageUrl && (
                      // biome-ignore lint/performance/noImgElement: small thumbnail, already resized on upload
                      <img
                        src={product.imageUrl}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 font-semibold">
                      <BidiText text={product.name} />
                    </span>
                    <span className="block truncate text-xs text-bone/60">
                      {product.categoryName}
                      {product.featured && " • مميّز في الواجهة"}
                    </span>
                  </span>
                </Link>
                <span className="font-semibold">
                  {formatMoney(product.priceMinor, BASE_CURRENCY)}
                </span>
                <StockForm
                  key={product.stock}
                  productId={product.id}
                  productName={product.name}
                  stock={product.stock}
                  low={product.stock <= LOW_STOCK}
                />
                <span>
                  <ProductStatusTag
                    active={product.active}
                    archived={product.archivedAt !== null}
                    categoryHidden={product.categoryHidden}
                  />
                </span>
                <Link
                  href={`/admin/products/${product.id}`}
                  aria-label={`تعديل ${product.name}`}
                  className="adm-btn"
                >
                  تعديل
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pager
        path="/admin/products"
        params={q ? { q } : listParams(filter)}
        page={page}
        hasNext={hasNext}
      />
    </>
  );
}
