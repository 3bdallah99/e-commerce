import { getServiceLabel } from "./categories";
import { GamepadIcon } from "./icons";

export function ProductVisual({
  name,
  serviceType,
  imageUrl,
  aspect = "poster",
  priority = false,
  grayscale = false,
}: {
  name: string;
  serviceType: string;
  imageUrl: string | null;
  aspect?: "poster" | "wide";
  priority?: boolean;
  grayscale?: boolean;
}) {
  const aspectClass = aspect === "wide" ? "aspect-[16/9]" : "aspect-[3/4]";

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden bg-ink-3 ${
        grayscale ? "grayscale" : ""
      }`}
    >
      {imageUrl ? (
        // biome-ignore lint/performance/noImgElement: Local game cover artwork served directly from public/products
        <img
          src={imageUrl}
          alt={name}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="halftone flex h-full w-full flex-col items-center justify-center gap-3 bg-brand-deep p-6 text-center">
          <GamepadIcon className="h-12 w-12 text-bone" />
          <span className="font-display text-sm text-bone">
            {getServiceLabel(serviceType)}
          </span>
        </div>
      )}
    </div>
  );
}
