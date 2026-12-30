/**
 * The pictures that came with the store have maps of near and far made by hand,
 * in public/products/depth. Every other picture gets a guess, see depth.ts.
 */
const MADE_BY_HAND = new Set([
  "ea-sports-fc.jpg",
  "fortnite-vbucks-13500.jpg",
  "fortnite-vbucks-5000.jpg",
  "fortnite-vip-rental.jpg",
  "mlbb-diamonds-1000.svg",
  "mlbb-diamonds-86.svg",
  "playstation-plus.jpg",
  "ps5-library-rental.jpg",
  "pubg-uc-660.svg",
  "xbox-game-pass.jpg",
]);

export function depthMapFor(imageUrl: string | null): string | null {
  const file = /^\/products\/([^/]+)$/.exec(imageUrl ?? "")?.[1];
  if (!file || !MADE_BY_HAND.has(file)) return null;
  return `/products/depth/${file.replace(/\.\w+$/, ".webp")}`;
}
