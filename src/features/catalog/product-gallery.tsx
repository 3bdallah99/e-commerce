"use client";

import { useState } from "react";
import { ProductVisual } from "./product-visual";

/** The product's poster, with small pictures to switch between more photos. */
export function ProductGallery({
  name,
  categoryName,
  images,
  grayscale,
}: {
  name: string;
  categoryName: string;
  images: readonly string[];
  grayscale: boolean;
}) {
  const [selected, setSelected] = useState(0);

  return (
    <>
      <ProductVisual
        name={name}
        categoryName={categoryName}
        imageUrl={images[selected] ?? images[0] ?? null}
        aspect="poster"
        sizes="(min-width: 1024px) 420px, 90vw"
        priority
        grayscale={grayscale}
      />
      {images.length > 1 && (
        <ul aria-label="صور المنتج" className="mt-1.5 grid grid-cols-4 gap-1.5">
          {images.map((url, index) => (
            <li key={url}>
              <button
                type="button"
                onClick={() => setSelected(index)}
                aria-label={`عرض الصورة ${index + 1}`}
                aria-pressed={index === selected}
                className={`block aspect-square w-full cursor-pointer overflow-hidden rounded border-2 focus-visible:outline-2 focus-visible:outline-brand ${
                  index === selected ? "border-brand" : "border-transparent"
                }`}
              >
                {/* biome-ignore lint/performance/noImgElement: already resized on upload */}
                <img
                  src={url}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
