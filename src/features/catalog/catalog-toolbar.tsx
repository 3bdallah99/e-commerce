import Form from "next/form";
import Link from "next/link";
import { BidiText } from "./bidi-text";
import { SERVICE_LABELS, SERVICE_TYPES, type ServiceType } from "./categories";
import {
  buildCatalogHref,
  type CatalogFilters,
  hasActiveFilters,
  QUICK_GAME_FILTERS,
  SORT_KEYS,
  SORT_LABELS,
} from "./filters";
import { SearchIcon } from "./icons";

export function CatalogToolbar({
  filters,
  totalActiveCount,
  matchedCount,
  serviceCounts,
}: {
  filters: CatalogFilters;
  totalActiveCount: number;
  matchedCount: number;
  serviceCounts: Partial<Record<ServiceType, number>>;
}) {
  const filtersActive = hasActiveFilters(filters);

  return (
    <div className="mb-8 space-y-4 rounded-2xl border border-white/[0.08] bg-[#12141e]/85 p-4 backdrop-blur-xl sm:p-5">
      {/* Top Row: Service Type Tabs (All, Top-Ups, Digital Games, Account Rentals, Subscriptions) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildCatalogHref(filters, { service: null })}
            scroll={false}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
              filters.service === null
                ? "bg-white text-slate-950 shadow-md"
                : "bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white"
            }`}
          >
            <span>جميع العروض</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] ${
                filters.service === null
                  ? "bg-slate-950/15 text-slate-900"
                  : "bg-white/[0.07] text-slate-400"
              }`}
            >
              {totalActiveCount}
            </span>
          </Link>

          {SERVICE_TYPES.map((service) => {
            const count = serviceCounts[service] ?? 0;
            const active = filters.service === service;
            return (
              <Link
                key={service}
                href={buildCatalogHref(filters, { service })}
                scroll={false}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                  active
                    ? "bg-blue-600 text-white shadow-[0_6px_20px_rgba(37,99,235,0.4)]"
                    : "bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white"
                }`}
              >
                <span>{SERVICE_LABELS[service]}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white/[0.07] text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Availability Filter */}
        <Link
          href={buildCatalogHref(filters, { inStock: !filters.inStock })}
          scroll={false}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            filters.inStock
              ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
              : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              filters.inStock ? "bg-emerald-400" : "bg-slate-500"
            }`}
          />
          <span>المتوفر فوراً فقط</span>
        </Link>
      </div>

      {/* Second Row: Quick Game Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-400 me-1">
          تصفية حسب اللعبة أو المنصة:
        </span>
        {QUICK_GAME_FILTERS.map((item) => {
          const active = filters.game === item.key;
          return (
            <Link
              key={item.key}
              href={buildCatalogHref(filters, {
                game: active ? null : item.key,
              })}
              scroll={false}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                active
                  ? "border-blue-400 bg-blue-500/20 text-blue-200"
                  : "border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-white/20 hover:text-white"
              }`}
            >
              <BidiText text={item.label} />
            </Link>
          );
        })}
      </div>

      {/* Third Row: Search Input & Sort Switcher */}
      <div className="flex flex-col gap-3 pt-1 lg:flex-row lg:items-center lg:justify-between">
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
            <SearchIcon className="pointer-events-none absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-slate-400" />
            <input
              id="catalog-search"
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="ابحث عن V-Bucks، تأجير حساب فورتنايت، ألعاب PS5 أو اشتراكات…"
              aria-label="ابحث في المتجر"
              className="w-full rounded-xl border border-white/10 bg-black/40 py-2.5 ps-10 pe-4 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="shrink-0 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-500"
          >
            بحث
          </button>

          {filters.q && (
            <Link
              href={buildCatalogHref(filters, { q: "" })}
              scroll={false}
              className="shrink-0 rounded-xl border border-white/10 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            >
              مسح
            </Link>
          )}
        </Form>

        <nav
          aria-label="ترتيب المنتجات"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-black/35 p-1"
        >
          {SORT_KEYS.map((sortKey) => {
            const active = filters.sort === sortKey;
            return (
              <Link
                key={sortKey}
                href={buildCatalogHref(filters, { sort: sortKey })}
                scroll={false}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-white/15 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {SORT_LABELS[sortKey]}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Active filter summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-400">
        <p>
          عرض{" "}
          <span className="font-mono font-bold text-white">{matchedCount}</span>{" "}
          من أصل{" "}
          <span className="font-mono font-semibold text-slate-300">
            {totalActiveCount}
          </span>{" "}
          عرض رقمي
          {filters.q ? ` لنتيجة البحث «${filters.q}»` : ""}
        </p>

        {filtersActive && (
          <Link
            href="/#catalog"
            scroll={false}
            className="font-semibold text-blue-400 hover:text-blue-300"
          >
            إعادة ضبط جميع الفلاتر
          </Link>
        )}
      </div>
    </div>
  );
}
