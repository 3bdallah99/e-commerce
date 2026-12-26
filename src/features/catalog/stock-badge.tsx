const LOW_STOCK_THRESHOLD = 5;

export function StockBadge({
  stock,
  compact = false,
}: {
  stock: number;
  compact?: boolean;
}) {
  if (stock <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200 ring-1 ring-rose-400/35 backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
        <span>نفدت الكمية</span>
      </span>
    );
  }

  if (stock <= LOW_STOCK_THRESHOLD) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40 backdrop-blur-md">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
        <span>{compact ? `متبقٍ ${stock}` : `متاح ${stock} فقط`}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/30 backdrop-blur-md">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      <span>متوفر فوراً</span>
    </span>
  );
}
