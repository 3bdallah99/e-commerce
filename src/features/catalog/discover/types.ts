import type { CategoryColor } from "@/db/schema";

/** What the "discover" section shows about one product. */
export type DiscoverItem = {
  id: string;
  slug: string;
  name: string;
  gameTitle: string;
  platform: string;
  /** Null for something the customer keeps. */
  duration: string | null;
  delivery: string;
  availability: string;
  price: string;
  badge: string;
  badgeColor: CategoryColor;
  ctaLabel: string;
  /** A small copy of the picture, or null when the product has none. */
  picture: string | null;
  /** A map of near and far made by hand. Without one it is guessed. */
  depth: string | null;
};

export type SceneOptions = {
  /** The whole section. Fingers and the mouse are followed on all of it. */
  stage: HTMLElement;
  /** Where the scene puts its canvas. */
  host: HTMLElement;
  /** The title and buttons, which the scene keeps clear of. */
  head: HTMLElement;
  items: readonly DiscoverItem[];
  /** The product to begin with. */
  start: number;
  /** Skips the entrance for a customer who comes back to the page. */
  seenBefore: boolean;
  /** `byCustomer` is false while the scene moves on its own. */
  onChange: (index: number, byCustomer: boolean) => void;
  onOpen: (index: number) => void;
  /** The graphics chip gave up, which phones do to save memory. */
  onLost: () => void;
};

export type Scene = {
  next: () => void;
  previous: () => void;
  destroy: () => void;
};

export const wrap = (value: number, count: number) =>
  ((value % count) + count) % count;

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const prefersCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
