import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PALETTES, type PaletteName } from "./palettes";

const BONE = "#f4eee1";

/** How far apart two colours are for the eye, by the WCAG formula. */
function contrast(first: string, second: string): number {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((start) => {
      const part = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [dark, bright] = [light(first), light(second)].sort((a, b) => a - b);
  return (bright + 0.05) / (dark + 0.05);
}

describe("PALETTES", () => {
  it.each(Object.keys(PALETTES) as PaletteName[])(
    "keeps every text in %s readable",
    (name) => {
      const { brand, lilac, ink, ink2, ink3 } = PALETTES[name];
      for (const [text, background] of [
        [BONE, brand],
        [brand, BONE],
        [lilac, ink],
        [lilac, ink2],
        [lilac, ink3],
        [ink, lilac],
        [BONE, ink3],
      ]) {
        expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it("starts with the colours written in globals.css", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const { brand, brandDeep, lilac, ink, ink2, ink3 } = PALETTES.royal;
    expect(css).toContain(`--brand: ${brand};`);
    expect(css).toContain(`--brand-deep: ${brandDeep};`);
    expect(css).toContain(`--lilac: ${lilac};`);
    expect(css).toContain(`--ink: ${ink};`);
    expect(css).toContain(`--ink-2: ${ink2};`);
    expect(css).toContain(`--ink-3: ${ink3};`);
  });
});
