const SKELETON_CARDS = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];

export function CatalogSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="جارٍ تحميل العروض والألعاب"
      className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="aspect-[16/9] animate-pulse rounded-3xl border border-white/10 bg-[#12141e] lg:col-span-8" />
        <div className="flex flex-col gap-3 lg:col-span-4">
          <div className="h-28 animate-pulse rounded-2xl bg-[#12141e]" />
          <div className="h-28 animate-pulse rounded-2xl bg-[#12141e]" />
          <div className="h-28 animate-pulse rounded-2xl bg-[#12141e]" />
        </div>
      </div>

      <div className="h-36 animate-pulse rounded-2xl border border-white/[0.07] bg-[#12141e]" />

      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {SKELETON_CARDS.map((key) => (
          <div key={key} className="space-y-3">
            <div className="aspect-[3/4] w-full animate-pulse rounded-2xl bg-[#12141e]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-800" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-slate-800" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="جارٍ تحميل تفاصيل العرض"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mb-8 h-5 w-56 animate-pulse rounded bg-slate-800" />
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="aspect-[3/4] animate-pulse rounded-3xl bg-[#12141e] lg:col-span-5" />
        <div className="space-y-5 lg:col-span-7">
          <div className="h-6 w-36 animate-pulse rounded-full bg-slate-800" />
          <div className="h-10 w-4/5 animate-pulse rounded bg-slate-800" />
          <div className="h-44 w-full animate-pulse rounded-2xl bg-[#12141e]" />
          <div className="h-32 w-full animate-pulse rounded-2xl bg-[#12141e]" />
        </div>
      </div>
    </div>
  );
}
