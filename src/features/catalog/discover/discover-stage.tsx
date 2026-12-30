"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BidiText } from "../bidi-text";
import { CategoryBadge } from "../category-badge";
import {
  ArrowForwardIcon,
  ChevronForwardIcon,
  LightIcon,
  SoundIcon,
} from "../icons";
import type { CardScene } from "./card-scene";
import type { TorchScene } from "./torch-scene";
import type { DiscoverItem, Scene } from "./types";
import "./discover.css";

/** A mouse and room for a wall. Everything else gets the card. */
const LARGE_SCREEN =
  "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

/** Tries again when the graphics chip gives up, but not for ever. */
const MAX_LOSSES = 3;

type Tip = "spin" | "hold" | null;

const TIPS = {
  spin: "أدر البطاقة بإصبعك",
  hold: "اضغط مطوّلاً لتدخل المشهد",
};

function wantsLessData() {
  const { connection } = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  return connection?.saveData === true;
}

/** The products as plain posters: before the scene, or instead of it. */
function PosterRow({ items }: { items: readonly DiscoverItem[] }) {
  return (
    <ul className="no-scrollbar flex min-h-0 flex-1 snap-x items-center gap-5 overflow-x-auto px-4 sm:px-8">
      {items.map((item) => (
        <li key={item.id} className="w-[200px] shrink-0 snap-center lg:w-60">
          <Link
            href={`/products/${item.slug}`}
            className="flex flex-col gap-4 focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-lilac"
          >
            <span className="paper block">
              <span className="block aspect-[3/4] overflow-hidden bg-brand-deep">
                {item.picture && (
                  // biome-ignore lint/performance/noImgElement: already a small copy
                  <img
                    src={item.picture}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="price-tag absolute -bottom-2 end-1 text-lg">
                {item.price}
              </span>
            </span>
            <span className="line-clamp-2 min-h-[2lh] text-sm font-bold leading-snug text-bone">
              <BidiText text={item.name} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const TOOL =
  "grid h-[46px] min-w-[46px] cursor-pointer place-items-center rounded-lg border-2 border-bone/30 bg-ink-2 text-bone transition-colors hover:border-lilac hover:text-lilac aria-pressed:border-tag aria-pressed:bg-tag aria-pressed:text-ink";

export function DiscoverStage({
  items,
  title,
  text,
  logo,
}: {
  items: readonly DiscoverItem[];
  title: string;
  text: string;
  logo: string;
}) {
  const router = useRouter();
  const stage = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const price = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  /** Where the customer was, for when they come back from a product. */
  const place = useRef({ index: 0, seen: false });

  const [near, setNear] = useState(false);
  const [kind, setKind] = useState<"card" | "torch" | null>(null);
  const [ready, setReady] = useState(false);
  const [losses, setLosses] = useState(0);
  const [index, setIndex] = useState(0);
  const [spoken, setSpoken] = useState("");
  const [tip, setTip] = useState<Tip>(null);
  const [sound, setSound] = useState(false);
  const [lights, setLights] = useState(false);

  // Nothing is loaded for a customer who never scrolls this far.
  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "700px 0px" },
    );
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || losses >= MAX_LOSSES || wantsLessData()) return;
    const query = window.matchMedia(LARGE_SCREEN);
    const choose = () => setKind(query.matches ? "torch" : "card");
    choose();
    query.addEventListener("change", choose);
    return () => query.removeEventListener("change", choose);
  }, [near, losses]);

  // The scene only needs to start again when what it shows has changed.
  const key = JSON.stringify(items);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the items, and `losses` starts it again
  useEffect(() => {
    if (!kind || losses >= MAX_LOSSES) return;
    let left = false;
    let created: Scene | null = null;

    const options = () => {
      if (!stage.current || !host.current || !head.current) return null;
      return {
        stage: stage.current,
        host: host.current,
        head: head.current,
        items,
        start: Math.min(place.current.index, items.length - 1),
        seenBefore: place.current.seen,
        onChange: (next: number, byCustomer: boolean) => {
          place.current.index = next;
          setIndex(next);
          if (byCustomer) {
            setSpoken(`${items[next].name}، ${items[next].price}`);
          }
        },
        onOpen: (next: number) => router.push(`/products/${items[next].slug}`),
        onLost: () => setLosses((count) => count + 1),
      };
    };

    async function start() {
      if (kind === "torch") {
        const { createTorchScene } = await import("./torch-scene");
        const shared = options();
        if (left || !shared || !label.current || !price.current) return null;
        return createTorchScene({
          ...shared,
          label: label.current,
          price: price.current,
        });
      }
      const { createCardScene } = await import("./card-scene");
      const shared = options();
      if (left || !shared || !foot.current) return null;
      return createCardScene({
        ...shared,
        foot: foot.current,
        logo,
        onLanded: () => setTip("spin"),
        onDive: () => setTip(null),
      });
    }

    start()
      .then((result) => {
        if (left) return result?.destroy();
        created = result;
        scene.current = result;
        if (result) {
          setReady(true);
          place.current.seen = true;
        }
      })
      .catch((error) => {
        // The posters stay, so the section works without the scene.
        console.warn("The discover scene did not start", error);
        if (!left) setKind(null);
      });

    return () => {
      left = true;
      created?.destroy();
      scene.current = null;
      setReady(false);
      setTip(null);
      setSound(false);
      setLights(false);
    };
  }, [kind, key, losses, logo, router]);

  // Each tip goes away by itself, and the second one follows the first.
  useEffect(() => {
    if (!tip) return;
    const timer = setTimeout(
      () => setTip(tip === "spin" ? "hold" : null),
      tip === "spin" ? 4200 : 4800,
    );
    return () => clearTimeout(timer);
  }, [tip]);

  const item = items[Math.min(index, items.length - 1)];
  const href = `/products/${item.slug}`;
  const shown = ready ? kind : null;

  return (
    <section
      ref={stage}
      aria-label={title || "عروض مختارة"}
      data-scene={shown ?? undefined}
      onKeyDown={(event) => {
        // Reading goes from right to left, so the next one is on the left.
        if (event.key === "ArrowLeft") scene.current?.next();
        else if (event.key === "ArrowRight") scene.current?.previous();
        else return;
        event.preventDefault();
      }}
      className="discover stitch-t stitch-b halftone relative isolate my-6 flex flex-col overflow-hidden bg-ink-2"
    >
      <div
        ref={host}
        className={`discover-host absolute inset-0 -z-10 ${ready ? "" : "invisible"}`}
      />

      <div
        ref={head}
        className="discover-ui pointer-events-none relative z-10 mx-auto flex w-full max-w-7xl items-start justify-between gap-3 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6"
      >
        <div className="min-w-0">
          {title && (
            <h2 className="font-display text-4xl leading-tight text-bone lg:text-5xl">
              <span className="marker">{title}</span>
            </h2>
          )}
          {text && (
            <p className="mt-1.5 text-xs leading-relaxed text-bone [text-shadow:0_1px_2px_var(--ink),0_0_10px_var(--ink)] sm:text-sm">
              {text}
            </p>
          )}
        </div>
        {shown && (
          <div className="pointer-events-auto flex shrink-0 gap-1.5">
            {shown === "torch" ? (
              <button
                type="button"
                aria-pressed={lights}
                onClick={() => {
                  (scene.current as TorchScene | null)?.setLights(!lights);
                  setLights(!lights);
                }}
                className={`${TOOL} !flex items-center gap-2 px-3.5 text-sm font-semibold`}
              >
                <LightIcon className="h-5 w-5" />
                {lights ? "أطفئ الضوء" : "أضئ الجدار"}
              </button>
            ) : (
              <button
                type="button"
                aria-pressed={sound}
                aria-label="صوت البطاقة"
                onClick={() => {
                  (scene.current as CardScene | null)?.setSound(!sound);
                  setSound(!sound);
                }}
                className={TOOL}
              >
                <SoundIcon on={sound} className="h-5 w-5" />
              </button>
            )}
            {items.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="العرض السابق"
                  onClick={() => scene.current?.previous()}
                  className={TOOL}
                >
                  <ChevronForwardIcon className="h-5 w-5 rotate-180" />
                </button>
                <button
                  type="button"
                  aria-label="العرض التالي"
                  onClick={() => scene.current?.next()}
                  className={TOOL}
                >
                  <ChevronForwardIcon className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {!shown && <PosterRow items={items} />}

      {kind === "torch" && (
        <div className={shown ? "" : "invisible"}>
          <div
            ref={price}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-10"
          >
            <span
              key={item.id}
              className="price-tag discover-slap px-4 text-3xl whitespace-nowrap"
            >
              {item.price}
            </span>
          </div>
          <div ref={label} className="absolute top-0 left-0 z-10 w-[318px]">
            <Link
              key={item.id}
              href={href}
              draggable={false}
              className="discover-drop group block rounded bg-bone px-4 pt-2.5 pb-3 text-ink shadow-[5px_5px_0_0_var(--brand)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-tag"
            >
              <span className="flex min-h-7 items-center justify-between gap-2">
                <CategoryBadge
                  badge={item.badge}
                  color={item.badgeColor}
                  className="shrink-0 text-sm whitespace-nowrap ring-1 ring-ink/15"
                />
                {item.gameTitle && (
                  <span dir="ltr" className="truncate font-spray text-brand">
                    <BidiText text={item.gameTitle} />
                  </span>
                )}
              </span>
              <span className="mt-1 line-clamp-2 text-[15px] leading-relaxed font-bold text-balance">
                <BidiText text={item.name} />
              </span>
              <span className="mt-1 flex items-center gap-1.5 font-display text-lg text-brand">
                {item.ctaLabel}
                <ArrowForwardIcon className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </span>
            </Link>
          </div>
        </div>
      )}

      {kind === "card" && (
        <div
          ref={foot}
          className={`discover-ui absolute inset-x-0 bottom-4 z-10 mx-auto w-full max-w-md px-5 text-center ${shown ? "" : "invisible"}`}
        >
          <p className="mb-2 flex min-h-12 items-center justify-center text-[15px] leading-6 font-bold text-bone [text-shadow:0_1px_3px_var(--ink),0_0_14px_var(--ink)]">
            <span className="line-clamp-2 text-balance">
              <BidiText text={item.name} />
            </span>
          </p>
          <Link
            href={href}
            className="btn-primary min-h-[50px] w-full text-xl focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-tag"
          >
            <span>{item.ctaLabel}</span>
            <ArrowForwardIcon className="h-5 w-5" />
          </Link>
        </div>
      )}

      {shown === "card" && tip && (
        <p
          key={tip}
          aria-hidden="true"
          className="discover-drop pointer-events-none absolute inset-x-0 top-[52%] z-10 text-center"
        >
          <span className="inline-block -rotate-1 rounded bg-tag px-3.5 py-1.5 text-sm font-bold text-ink">
            {TIPS[tip]}
          </span>
        </p>
      )}

      <p aria-live="polite" className="sr-only">
        {spoken}
      </p>
    </section>
  );
}
