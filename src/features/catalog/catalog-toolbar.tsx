import Form from "next/form";
import Link from "next/link";
import type { Game } from "@/features/appearance/settings";
import { BidiText } from "./bidi-text";
import type { CategoryLink } from "./categories";
import {
  buildCatalogHref,
  type CatalogFilters,
  hasActiveFilters,
  SORT_KEYS,
  SORT_LABELS,
} from "./filters";
import { SearchIcon } from "./icons";

export function CatalogToolbar({
  filters,
  totalActiveCount,
  matchedCount,
  serviceCounts,
  categories,
  games,
  searchHint,
}: {
  filters: CatalogFilters;
  totalActiveCount: number;
  matchedCount: number;
  serviceCounts: Record<string, number>;
  categories: readonly CategoryLink[];
  games: readonly Game[];
  searchHint: string;
}) {
  const filtersActive = hasActiveFilters(filters);
  const gameButtons = games.filter(({ hidden }) => !hidden);

  return (
    <div className="panel mb-8 space-y-4 p-3.5 sm:p-5">
      {/* Search + sort. 16px text on mobile avoids iOS zoom. */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Form
          action="/"
          scroll={false}
          className="flex flex-1 items-center gap-2"
        >
          {filters.service && (
            <input type="hidden" name="service" value={filters.service} />
          )}
          {filters.game && (
            <input type="hidden" name="game" value={filters.game} />
          )}
          {filters.sort !== "featured" && (
            <input type="hidden" name="sort" value={filters.sort} />
          )}
          {filters.inStock && <input type="hidden" name="inStock" value="1" />}

          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-lilac" />
            <input
              id="catalog-search"
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder={searchHint}
              aria-label="ابحث في المتجر"
              className="field min-h-11 w-full scroll-mt-32 py-2.5 ps-10 pe-3.5 text-base sm:text-sm lg:scroll-mt-48"
            />
          </div>

          <button
            type="submit"
            className="btn-brand min-h-11 shrink-0 px-5 py-2.5 text-base"
          >
            بحث
          </button>

          {filters.q && (
            <Link
              href={buildCatalogHref(filters, { q: "" })}
              scroll={false}
              className="btn-ghost min-h-11 shrink-0 px-3.5 text-sm"
            >
              مسح
            </Link>
          )}
        </Form>

        <div className="flex items-center justify-between gap-2">
          <nav
            aria-label="ترتيب المنتجات"
            className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto lg:flex-none"
          >
            {SORT_KEYS.map((sortKey) => (
              <Link
                key={sortKey}
                href={buildCatalogHref(filters, { sort: sortKey })}
                scroll={false}
                data-active={filters.sort === sortKey}
                className="chip shrink-0 px-3 py-1.5 text-xs"
              >
                {SORT_LABELS[sortKey]}
              </Link>
            ))}
          </nav>

          <Link
            href={buildCatalogHref(filters, { inStock: !filters.inStock })}
            scroll={false}
            data-active={filters.inStock}
            className="chip min-h-9 shrink-0 px-3 py-1.5 text-xs"
          >
            المتوفر فقط
          </Link>
        </div>
      </div>

      {/* Service tabs */}
      <div className="no-scrollbar stitch-t -mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto px-1 pt-4 lg:mx-0 lg:flex-wrap lg:overflow-visible">
        <Link
          href={buildCatalogHref(filters, { service: null })}
          scroll={false}
          data-active={filters.service === null}
          className="chip min-h-10 shrink-0 px-4 py-2 text-sm"
        >
          <span>كل العروض</span>
          <span className="font-display text-xs opacity-70">
            {totalActiveCount}
          </span>
        </Link>

        {categories.map(({ slug, name }) => (
          <Link
            key={slug}
            href={buildCatalogHref(filters, { service: slug })}
            scroll={false}
            data-active={filters.service === slug}
            className="chip min-h-10 shrink-0 px-4 py-2 text-sm"
          >
            <span>{name}</span>
            <span className="font-display text-xs opacity-70">
              {serviceCounts[slug] ?? 0}
            </span>
          </Link>
        ))}
      </div>

      {/* Quick game filters */}
      {gameButtons.length > 0 && (
        <div className="no-scrollbar -mx-1 flex flex-nowrap items-center gap-2 overflow-x-auto px-1 py-0.5 lg:mx-0 lg:flex-wrap lg:overflow-visible">
          <span className="shrink-0 font-display text-base text-tag">
            الألعاب
          </span>
          {gameButtons.map((item) => (
            <Link
              key={item.key}
              href={buildCatalogHref(filters, {
                game: filters.game === item.key ? null : item.key,
              })}
              scroll={false}
              data-active={filters.game === item.key}
              className="chip min-h-9 shrink-0 px-3 py-1 text-xs"
            >
              <BidiText text={item.label} />
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-bone/60">
        <p>
          عرض{" "}
          <span className="font-display text-sm text-bone">{matchedCount}</span>{" "}
          من أصل{" "}
          <span className="font-display text-sm text-bone">
            {totalActiveCount}
          </span>{" "}
          عرض
          {filters.q ? ` لنتيجة البحث «${filters.q}»` : ""}
        </p>

        {filtersActive && (
          <Link
            href="/#catalog"
            scroll={false}
            className="font-semibold text-tag underline decoration-2 underline-offset-4 hover:text-lilac"
          >
            إعادة ضبط الفلاتر
          </Link>
        )}
      </div>
    </div>
  );
}
