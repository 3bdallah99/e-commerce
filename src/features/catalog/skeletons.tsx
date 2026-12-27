import { UiverseLoader } from "@/lib/uiverse-loader";

export function CatalogSkeleton() {
  return <UiverseLoader label="جارٍ تحميل العروض والألعاب…" />;
}

export function ProductDetailSkeleton() {
  return <UiverseLoader label="جارٍ تحميل تفاصيل العرض…" />;
}
