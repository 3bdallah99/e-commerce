import { SkeletonBlock, SkeletonContainer } from "@/lib/skeleton";

const HERO_PICKER_KEYS = ["h1", "h2", "h3"] as const;
const FILTER_CHIP_KEYS = ["c1", "c2", "c3", "c4", "c5"] as const;
const PRODUCT_CARD_KEYS = [
  "p1",
  "p2",
  "p3",
  "p4",
  "p5",
  "p6",
  "p7",
  "p8",
] as const;
const META_TILE_KEYS = ["m1", "m2", "m3", "m4"] as const;

export function CatalogSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل العروض والألعاب…"
      className="mx-auto w-full max-w-7xl space-y-8 px-3.5 py-6 sm:space-y-10 sm:px-6 sm:py-10 lg:px-8"
    >
      {/* Hero spotlight */}
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="panel overflow-hidden p-4 sm:p-6 lg:col-span-8">
          <SkeletonBlock className="aspect-16/9 w-full rounded-xl sm:aspect-21/10" />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2.5">
              <SkeletonBlock className="h-6 w-24 rounded-md" />
              <SkeletonBlock className="h-9 w-64 sm:w-80" />
            </div>
            <SkeletonBlock className="h-11 w-36 rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 lg:col-span-4 lg:grid-cols-1">
          {HERO_PICKER_KEYS.map((key) => (
            <div
              key={key}
              className="panel flex items-center gap-3 p-3 sm:p-3.5"
            >
              <SkeletonBlock className="h-14 w-14 shrink-0 rounded-lg" />
              <div className="hidden min-w-0 flex-1 space-y-2 lg:block">
                <SkeletonBlock className="h-4 w-3/4" />
                <SkeletonBlock className="h-3.5 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Catalog toolbar */}
      <div className="panel space-y-4 p-3.5 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SkeletonBlock className="h-11 flex-1 rounded-lg" />
          <SkeletonBlock className="h-11 w-24 rounded-lg" />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_CHIP_KEYS.map((key) => (
            <SkeletonBlock key={key} className="h-9 w-24 rounded-lg" />
          ))}
        </div>
      </div>

      {/* Product poster grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
        {PRODUCT_CARD_KEYS.map((key) => (
          <div key={key} className="panel flex flex-col gap-3 p-3">
            <SkeletonBlock className="aspect-4/5 w-full rounded-lg" />
            <div className="space-y-2 pt-1">
              <SkeletonBlock className="h-4 w-4/5" />
              <SkeletonBlock className="h-3.5 w-1/2" />
            </div>
            <div className="mt-auto flex items-center justify-between pt-1">
              <SkeletonBlock className="h-7 w-20 rounded-md" />
              <SkeletonBlock className="h-6 w-14 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonContainer>
  );
}

export function ProductDetailSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل تفاصيل العرض…"
      className="mx-auto w-full max-w-7xl space-y-6 px-3.5 py-6 sm:px-6 sm:py-10 lg:px-8"
    >
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <SkeletonBlock className="h-5 w-16" />
        <SkeletonBlock className="h-5 w-24" />
        <SkeletonBlock className="h-5 w-36" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Poster / Gallery column */}
        <div className="panel p-3 sm:p-4 lg:col-span-5">
          <SkeletonBlock className="aspect-4/5 w-full rounded-xl" />
        </div>

        {/* Details & Actions column */}
        <div className="space-y-5 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <SkeletonBlock className="h-6 w-24 rounded-md" />
              <SkeletonBlock className="h-6 w-28 rounded-md" />
            </div>
            <SkeletonBlock className="h-10 w-4/5" />
            <SkeletonBlock className="h-5 w-1/2" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {META_TILE_KEYS.map((key) => (
              <div key={key} className="panel space-y-2 p-3.5">
                <SkeletonBlock className="h-3.5 w-12" />
                <SkeletonBlock className="h-5 w-20" />
              </div>
            ))}
          </div>

          <div className="panel panel-raised space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <SkeletonBlock className="h-10 w-36 rounded-md" />
              <SkeletonBlock className="h-7 w-24 rounded-md" />
            </div>
            <SkeletonBlock className="h-12 w-full rounded-lg" />
          </div>

          <div className="panel space-y-3 p-5 sm:p-6">
            <SkeletonBlock className="h-6 w-32" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-5/6" />
            <SkeletonBlock className="h-4 w-2/3" />
          </div>
        </div>
      </div>
    </SkeletonContainer>
  );
}

export function StoreLoadingSkeleton() {
  return (
    <SkeletonContainer
      label="جارٍ تحميل المتجر…"
      className="mx-auto w-full max-w-7xl space-y-6 px-3.5 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="space-y-2.5">
        <SkeletonBlock className="h-9 w-56 sm:h-11 sm:w-72" />
        <SkeletonBlock className="h-4 w-72 max-w-full" />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="panel space-y-4 p-5 sm:p-6 lg:col-span-8">
          <SkeletonBlock className="h-6 w-40" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-11/12" />
          <SkeletonBlock className="h-4 w-4/5" />
          <SkeletonBlock className="h-28 w-full rounded-xl" />
        </div>
        <div className="panel space-y-4 p-5 sm:p-6 lg:col-span-4">
          <SkeletonBlock className="h-6 w-32" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-3/4" />
          <SkeletonBlock className="h-12 w-full rounded-lg" />
        </div>
      </div>
    </SkeletonContainer>
  );
}
