import { getServiceLabel } from "./categories";
import { GamepadIcon } from "./icons";

export function ProductVisual({
  name,
  serviceType,
  imageUrl,
  aspect = "poster",
  priority = false,
}: {
  name: string;
  serviceType: string;
  imageUrl: string | null;
  aspect?: "poster" | "wide";
  priority?: boolean;
}) {
  const aspectClass = aspect === "wide" ? "aspect-[16/9]" : "aspect-[3/4]";

  return (
    <div
      className={`relative ${aspectClass} w-full overflow-hidden bg-[#12141e]`}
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
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-blue-950/60 via-[#12141e] to-indigo-950/60 p-6 text-center">
          <GamepadIcon className="h-12 w-12 text-blue-400/80" />
          <span className="text-xs font-semibold text-slate-300">
            {getServiceLabel(serviceType)}
          </span>
        </div>
      )}
    </div>
  );
}
