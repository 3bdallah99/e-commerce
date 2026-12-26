"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BidiText } from "./bidi-text";
import {
  getServiceBadge,
  getServiceBadgeStyle,
  getServiceCtaLabel,
} from "./categories";
import { ArrowForwardIcon, BoltIcon, ClockTimerIcon } from "./icons";

export type SpotlightItem = {
  id: string;
  slug: string;
  name: string;
  description: string;
  serviceType: string;
  gameTitle: string;
  platform: string;
  deliveryLabel: string;
  rentalDuration: string | null;
  imageUrl: string | null;
  bannerUrl: string | null;
  displayPrice: string;
};

export function HeroSpotlight({ items }: { items: SpotlightItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  const active = items[activeIndex] ?? items[0];
  if (!active) return null;

  const heroImage = active.bannerUrl ?? active.imageUrl;

  return (
    <section
      aria-label="أبرز العروض المختارة"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="mx-auto max-w-7xl px-4 pt-6 pb-4 sm:px-6 lg:px-8"
    >
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Main Widescreen Cinematic Stage (8 cols) */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#12141e] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] lg:col-span-8">
          <div className="relative aspect-[4/3] w-full sm:aspect-[16/9]">
            {heroImage && (
              // biome-ignore lint/performance/noImgElement: Local high-resolution hero artwork
              <img
                key={active.id}
                src={heroImage}
                alt={active.name}
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover transition-all duration-700"
              />
            )}

            {/* Cinematic dark gradients tailored for RTL legibility */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#090a0f] via-[#090a0f]/55 to-transparent"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-l from-[#090a0f]/90 via-[#090a0f]/45 to-transparent"
            />

            {/* Top Badges */}
            <div className="absolute top-4 start-4 end-4 flex flex-wrap items-center justify-between gap-2 sm:top-6 sm:start-6 sm:end-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md ${getServiceBadgeStyle(active.serviceType)}`}
                >
                  {getServiceBadge(active.serviceType)}
                </span>
                <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-md">
                  <BidiText text={active.platform} />
                </span>
                {active.rentalDuration && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-950/60 px-3 py-1 text-xs font-semibold text-amber-200 backdrop-blur-md">
                    <ClockTimerIcon className="h-3.5 w-3.5" />
                    <span>{active.rentalDuration}</span>
                  </span>
                )}
              </div>

              <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3 py-1 text-xs text-emerald-300 backdrop-blur-md sm:inline-flex">
                <BoltIcon className="h-3.5 w-3.5" />
                <span>{active.deliveryLabel}</span>
              </span>
            </div>

            {/* Bottom Overlay Content */}
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
              <div className="max-w-xl space-y-3">
                {active.gameTitle && (
                  <p className="text-xs font-bold tracking-wide text-blue-300">
                    <BidiText text={active.gameTitle} />
                  </p>
                )}

                <h1 className="text-2xl font-black leading-snug text-white sm:text-3xl lg:text-4xl">
                  <BidiText text={active.name} />
                </h1>

                {active.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    <BidiText text={active.description} />
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href={`/products/${active.slug}`}
                    className="inline-flex items-center gap-2.5 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition-all hover:bg-blue-50 hover:scale-[1.02]"
                  >
                    <span>{getServiceCtaLabel(active.serviceType)}</span>
                    <ArrowForwardIcon className="h-4 w-4" />
                  </Link>

                  <div className="rounded-xl border border-white/15 bg-black/50 px-4 py-2 backdrop-blur-md">
                    <span className="block text-[10px] text-slate-400">
                      يبدأ من
                    </span>
                    <span className="text-base font-black text-white sm:text-lg">
                      {active.displayPrice}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Vertical Spotlight Selector Rail (4 cols — Epic Games Store style) */}
        <div className="flex flex-col justify-between gap-2.5 lg:col-span-4">
          {items.map((item, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group flex w-full items-center gap-3.5 rounded-2xl border p-3 text-start transition-all duration-300 ${
                  selected
                    ? "border-white/20 bg-white/[0.09] shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                    : "border-white/[0.05] bg-[#12141e]/75 hover:border-white/15 hover:bg-white/[0.05]"
                }`}
              >
                <div className="h-20 w-15 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-slate-900">
                  {item.imageUrl && (
                    // biome-ignore lint/performance/noImgElement: Local thumbnail poster
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="eager"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${getServiceBadgeStyle(item.serviceType)}`}
                  >
                    {getServiceBadge(item.serviceType)}
                  </span>
                  <p className="line-clamp-2 text-xs font-bold leading-snug text-white sm:text-sm">
                    <BidiText text={item.name} />
                  </p>
                  <p className="text-xs font-extrabold text-blue-300">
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
