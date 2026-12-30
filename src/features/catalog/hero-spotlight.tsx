"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BidiText } from "./bidi-text";
import type { Category } from "./categories";
import { CategoryBadge } from "./category-badge";
import { ArrowForwardIcon, BoltIcon, ClockTimerIcon } from "./icons";
import { responsivePicture } from "./product-picture";

export type SpotlightItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: Pick<Category, "badge" | "color" | "ctaLabel">;
  gameTitle: string;
  platform: string;
  deliveryLabel: string;
  rentalDuration: string | null;
  imageUrl: string | null;
  bannerUrl: string | null;
  displayPrice: string;
};

export function HeroSpotlight({
  items,
  title,
}: {
  items: SpotlightItem[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  const active = items[activeIndex] ?? items[0];
  if (!active) return null;

  const heroImage = active.bannerUrl ?? active.imageUrl;

  return (
    <section
      aria-label={title || "أبرز العروض المختارة"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mx-auto max-w-7xl px-3.5 pt-6 pb-3 sm:px-6 sm:pt-9 lg:px-8"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Main billboard */}
        <div className="lg:col-span-8">
          <div className="paper tape lg:-rotate-[0.6deg]">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-ink-3">
              {heroImage && (
                // biome-ignore lint/performance/noImgElement: Local high-resolution hero artwork
                <img
                  key={active.id}
                  {...responsivePicture(
                    heroImage,
                    "(min-width: 1280px) 800px, (min-width: 1024px) 66vw, 100vw",
                  )}
                  alt={active.name}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
              <div
                aria-hidden="true"
                className="halftone pointer-events-none absolute inset-0 opacity-30 mix-blend-multiply"
              />

              <div className="absolute top-3 start-3 end-3 flex flex-wrap items-start justify-between gap-2 sm:top-4 sm:start-4 sm:end-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <CategoryBadge
                    badge={active.category.badge}
                    color={active.category.color}
                    className="text-sm sm:text-base"
                  />
                  {active.platform && (
                    <span className="stamp rotate-2 bg-ink px-2 text-xs text-bone sm:text-sm">
                      <BidiText text={active.platform} />
                    </span>
                  )}
                  {active.rentalDuration && (
                    <span className="stamp inline-flex rotate-1 items-center gap-1 bg-tag text-xs text-ink sm:text-sm">
                      <ClockTimerIcon className="h-3.5 w-3.5" />
                      <span>{active.rentalDuration}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 space-y-3 sm:mt-9">
            <div className="flex flex-wrap items-center gap-3">
              {active.gameTitle && (
                <p
                  dir="ltr"
                  className="font-spray text-lg tracking-wide text-lilac sm:text-xl"
                >
                  <BidiText text={active.gameTitle} />
                </p>
              )}
              {active.deliveryLabel && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ok">
                  <BoltIcon className="h-3.5 w-3.5" />
                  <span>{active.deliveryLabel}</span>
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl leading-[1.25] text-bone sm:text-5xl">
              <span className="marker">
                <BidiText text={active.name} />
              </span>
            </h1>

            {active.description && (
              <p className="line-clamp-2 max-w-2xl text-sm leading-relaxed text-bone/70 sm:text-base">
                <BidiText text={active.description} />
              </p>
            )}

            <div className="flex flex-wrap items-center gap-5 pt-3">
              <Link
                href={`/products/${active.slug}`}
                className="btn-primary min-h-12 flex-1 px-7 py-3 text-lg sm:flex-none sm:text-xl"
              >
                <span>{active.category.ctaLabel}</span>
                <ArrowForwardIcon className="h-5 w-5" />
              </Link>

              <span className="price-tag px-4 text-2xl sm:text-3xl">
                {active.displayPrice}
              </span>
            </div>
          </div>
        </div>

        {/* Picker: swipe strip on mobile, stacked tickets on desktop */}
        <div className="no-scrollbar -mx-3.5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3.5 pt-2 pb-3 sm:-mx-6 sm:px-6 lg:col-span-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pt-0 lg:pb-0">
          {title && (
            <h2 className="hidden font-display text-xl text-tag lg:block">
              {title}
            </h2>
          )}
          {items.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-pressed={selected}
                className={`group flex w-[250px] shrink-0 snap-start items-center gap-3 rounded-lg border-2 p-2.5 text-start transition-all duration-150 sm:w-[285px] lg:w-full ${
                  selected
                    ? "border-bone bg-bone text-ink shadow-[4px_4px_0_0_var(--brand)] lg:-rotate-1"
                    : "border-bone/15 bg-ink-2 text-bone hover:border-lilac"
                }`}
              >
                <div className="h-[72px] w-14 shrink-0 overflow-hidden rounded border-2 border-ink/20 bg-ink-3">
                  {item.imageUrl && (
                    // biome-ignore lint/performance/noImgElement: Local thumbnail poster
                    <img
                      {...responsivePicture(item.imageUrl, "56px")}
                      alt={item.name}
                      loading="eager"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <CategoryBadge
                    badge={item.category.badge}
                    color={item.category.color}
                    className={`rotate-0 text-[11px] ${
                      selected ? "" : "ring-1 ring-bone/10"
                    }`}
                  />
                  <p className="line-clamp-2 text-[13px] font-bold leading-snug">
                    <BidiText text={item.name} />
                  </p>
                  <p
                    className={`font-display text-base ${selected ? "text-brand" : "text-tag"}`}
                  >
                    {item.displayPrice}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
