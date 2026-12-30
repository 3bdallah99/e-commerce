import { describe, expect, it } from "vitest";
import { DEPTH_HEIGHT, DEPTH_WIDTH, estimateDepth } from "./depth";

type Colour = [number, number, number];

/** A picture with one colour for each point, given as parts of its size. */
function picture(colour: (x: number, y: number) => Colour) {
  const pixels = new Uint8ClampedArray(DEPTH_WIDTH * DEPTH_HEIGHT * 4);
  for (let y = 0; y < DEPTH_HEIGHT; y++) {
    for (let x = 0; x < DEPTH_WIDTH; x++) {
      const at = (y * DEPTH_WIDTH + x) * 4;
      pixels.set([...colour(x / DEPTH_WIDTH, y / DEPTH_HEIGHT), 255], at);
    }
  }
  return pixels;
}

const read = (pixels: ArrayLike<number>) => {
  const depth = estimateDepth(pixels, DEPTH_WIDTH, DEPTH_HEIGHT);
  return (x: number, y: number) =>
    depth[
      Math.floor(y * DEPTH_HEIGHT) * DEPTH_WIDTH + Math.floor(x * DEPTH_WIDTH)
    ];
};

describe("estimateDepth", () => {
  it("brings what stands in the middle in front of the background", () => {
    const at = read(
      picture((x, y) =>
        Math.hypot(x - 0.5, (y - 0.5) * 1.3) < 0.22
          ? [240, 180, 40]
          : [20, 16, 40],
      ),
    );
    expect(at(0.5, 0.5)).toBeGreaterThan(at(0.08, 0.1) + 90);
    expect(at(0.5, 0.5)).toBeGreaterThan(at(0.92, 0.5) + 90);
  });

  it("gives a plain picture a floor that comes nearer, and nothing else", () => {
    const at = read(picture(() => [90, 90, 90]));
    expect(at(0.5, 0.2)).toBe(at(0.1, 0.5));
    expect(at(0.5, 0.98)).toBeGreaterThan(at(0.5, 0.5));
  });

  it("answers for every pixel", () => {
    const pixels = picture((x) => [x * 255, 0, 0]);
    expect(estimateDepth(pixels, DEPTH_WIDTH, DEPTH_HEIGHT)).toHaveLength(
      DEPTH_WIDTH * DEPTH_HEIGHT,
    );
  });
});
