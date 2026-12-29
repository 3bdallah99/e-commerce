/*
 * From Uiverse.io by ilkhoeri - https://uiverse.io/ilkhoeri/swift-panda-38
 * MIT License, Copyright (c) ilkhoeri (ilkhoeri)
 */

import Link from "next/link";
import type { CSSProperties } from "react";
import "./carousel-3d.css";

const CARD_NEON_COLORS = [
  "142, 249, 252",
  "142, 252, 204",
  "142, 252, 157",
  "215, 252, 142",
  "252, 252, 142",
  "252, 208, 142",
  "252, 142, 142",
  "252, 142, 239",
  "204, 142, 252",
  "142, 202, 252",
] as const;

export type Carousel3DItem = {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  displayPrice: string;
};

type InnerCarouselStyle = CSSProperties & {
  "--quantity": number;
};

type CardItemStyle = CSSProperties & {
  "--index": number;
  "--color-card": string;
};

export function Carousel3DShowcase({
  items,
  title,
  text,
}: {
  items: Carousel3DItem[];
  title: string;
  text: string;
}) {
  const ringItems = items.slice(0, 10);
  if (ringItems.length === 0) return null;

  const innerStyle: InnerCarouselStyle = {
    "--quantity": ringItems.length,
  };

  return (
    <section
      aria-label={title || "عروض دوّارة"}
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
    >
      <div className="panel panel-raised halftone relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-6 sm:pt-5">
          <div>
            {title && (
              <h2 className="font-display text-2xl text-bone sm:text-3xl">
                <span className="marker">{title}</span>
              </h2>
            )}
            {text && (
              <p className="mt-2 text-[11px] text-bone/60 sm:text-xs">{text}</p>
            )}
          </div>
          <span className="stamp rotate-2 bg-tag text-sm text-ink">360°</span>
        </div>

        <div className="h-[255px] w-full sm:h-[370px]">
          <div dir="ltr" className="uiverse-swift-panda-wrapper">
            <div className="uiverse-swift-panda-inner" style={innerStyle}>
              {ringItems.map((item, index) => {
                const colorCard =
                  CARD_NEON_COLORS[index % CARD_NEON_COLORS.length];
                const cardStyle: CardItemStyle = {
                  "--index": index,
                  "--color-card": colorCard,
                };

                return (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    title={`${item.name} — ${item.displayPrice}`}
                    aria-label={`${item.name} (${item.displayPrice})`}
                    className="uiverse-swift-panda-card"
                    style={cardStyle}
                  >
                    <div className="uiverse-swift-panda-img">
                      {item.imageUrl && (
                        // biome-ignore lint/performance/noImgElement: Local game poster inside 3D CSS transform stage
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="uiverse-swift-panda-poster"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="uiverse-swift-panda-tint"
                      />
                      <span
                        dir="rtl"
                        className="absolute inset-x-1 bottom-1 truncate rounded bg-tag px-1.5 py-0.5 text-center font-display text-[11px] text-ink"
                      >
                        {item.displayPrice}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
