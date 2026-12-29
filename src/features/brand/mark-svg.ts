import { PALETTES, type PaletteName } from "@/features/appearance/palettes";

/** The shapes of `BrandMark` as a file, in the colours of one palette. */
export function markSvg(palette: PaletteName): string {
  const { brand } = PALETTES[palette];
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 68" width="180" height="180" fill="none">',
    '<polygon points="7,7 55,7 67,19 67,67 19,67 7,55" fill="#ffd23f"/>',
    `<polygon points="2,2 50,2 62,14 62,62 14,62 2,50" fill="${brand}" stroke="#f4eee1" stroke-width="3" stroke-linejoin="round"/>`,
    '<polygon points="13,15 25,15 32,33 39,15 51,15 36,48 28,48" fill="#f4eee1"/>',
    "</svg>",
  ].join("");
}
