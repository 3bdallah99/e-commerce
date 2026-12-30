import { GamepadIcon } from "./icons";
import { responsivePicture } from "./product-picture";

export function ProductVisual({
  name,
  categoryName,
  imageUrl,
  aspect = "poster",
  sizes = "(min-width: 1024px) 300px, (min-width: 640px) 33vw, 50vw",
  priority = false,
  grayscale = false,
}: {
  name: string;
  categoryName: string;
  imageUrl: string | null;
  aspect?: "poster" | "wide";
  /** How wide it is on the page, so the browser loads a copy that fits. */
  sizes?: string;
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
          {...responsivePicture(imageUrl, sizes)}
          alt={name}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="halftone flex h-full w-full flex-col items-center justify-center gap-3 bg-brand-deep p-6 text-center">
          <GamepadIcon className="h-12 w-12 text-bone" />
          <span className="font-display text-sm text-bone">{categoryName}</span>
        </div>
      )}
    </div>
  );
}
