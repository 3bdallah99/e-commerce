const LOW_STOCK_THRESHOLD = 5;

/** The words of the compact badge, for places that draw their own. */
export function stockLabel(stock: number): string {
  if (stock <= 0) return "نفدت الكمية";
  return stock <= LOW_STOCK_THRESHOLD ? `متبقٍ ${stock}` : "متوفر فوراً";
}

/** Small status stamp. Colors are functional (green, yellow, red), not decorative. */
export function StockBadge({
  stock,
  compact = false,
}: {
  stock: number;
  compact?: boolean;
}) {
  if (stock <= 0) {
    return (
      <span className="stamp bg-hot text-ink text-[11px]">نفدت الكمية</span>
    );
  }

  if (stock <= LOW_STOCK_THRESHOLD) {
    return (
      <span className="stamp bg-tag text-ink text-[11px]">
        {compact ? stockLabel(stock) : `متاح ${stock} فقط`}
      </span>
    );
  }

  return <span className="stamp bg-ok text-ink text-[11px]">متوفر فوراً</span>;
}
