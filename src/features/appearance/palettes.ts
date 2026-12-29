/**
 * Ready-made colour sets for the store. Each one keeps its text readable, which
 * palettes.test.ts checks. White, yellow, green and coral stay the same in all
 * of them; the first set has the same values as `:root` in globals.css.
 */
export const PALETTES = {
  royal: {
    label: "بنفسجي",
    brand: "#6d2fe0",
    brandDeep: "#3d1b94",
    lilac: "#b69cff",
    ink: "#0c0914",
    ink2: "#150f24",
    ink3: "#201736",
  },
  blue: {
    label: "أزرق",
    brand: "#1f58d6",
    brandDeep: "#163a8c",
    lilac: "#9dbcff",
    ink: "#080c15",
    ink2: "#0e1525",
    ink3: "#172138",
  },
  teal: {
    label: "فيروزي",
    brand: "#0b7383",
    brandDeep: "#0a4852",
    lilac: "#86dbe8",
    ink: "#070e10",
    ink2: "#0c181b",
    ink3: "#13262a",
  },
  green: {
    label: "أخضر",
    brand: "#0e7a4c",
    brandDeep: "#0b4b31",
    lilac: "#9be3bf",
    ink: "#070f0b",
    ink2: "#0d1913",
    ink3: "#15281f",
  },
  red: {
    label: "أحمر",
    brand: "#c4213f",
    brandDeep: "#761429",
    lilac: "#ffa9b6",
    ink: "#12080b",
    ink2: "#1e0e13",
    ink3: "#2f161e",
  },
  orange: {
    label: "برتقالي",
    brand: "#b84a0c",
    brandDeep: "#6e2c08",
    lilac: "#ffbd91",
    ink: "#110b07",
    ink2: "#1d130c",
    ink3: "#2d1e14",
  },
  pink: {
    label: "وردي",
    brand: "#b8277f",
    brandDeep: "#6d174b",
    lilac: "#ffa6d8",
    ink: "#11080e",
    ink2: "#1d0e18",
    ink3: "#2d1726",
  },
  graphite: {
    label: "رمادي",
    brand: "#566074",
    brandDeep: "#333a48",
    lilac: "#c3cddd",
    ink: "#0b0c0f",
    ink2: "#13151a",
    ink3: "#1e2129",
  },
} as const;

export type PaletteName = keyof typeof PALETTES;

/** The colours of a set as CSS variables, for the `style` of an element. */
export function paletteStyle(name: PaletteName): React.CSSProperties {
  const palette = PALETTES[name];
  return {
    "--brand": palette.brand,
    "--brand-deep": palette.brandDeep,
    "--lilac": palette.lilac,
    "--ink": palette.ink,
    "--ink-2": palette.ink2,
    "--ink-3": palette.ink3,
  } as React.CSSProperties;
}
