/**
 * Guesses how near each part of a picture is, so any picture an admin uploads
 * gets some depth without extra work. It looks for what differs from the edges
 * of the picture, has fine detail and is near the middle. It runs on a small
 * copy and is only a guess, so scenes use it with less depth than a map made
 * by hand.
 */

export const DEPTH_WIDTH = 96;
export const DEPTH_HEIGHT = 128;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** The mean around each pixel, in time that does not depend on the radius. */
function boxBlur(
  source: Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  const rows = new Float32Array(source.length);
  const result = new Float32Array(source.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0, sum = 0, count = 0; x < width + radius; x++) {
      if (x < width) {
        sum += source[y * width + x];
        count++;
      }
      if (x > 2 * radius) {
        sum -= source[y * width + x - 2 * radius - 1];
        count--;
      }
      if (x >= radius) rows[y * width + x - radius] = sum / count;
    }
  }
  for (let x = 0; x < width; x++) {
    for (let y = 0, sum = 0, count = 0; y < height + radius; y++) {
      if (y < height) {
        sum += rows[y * width + x];
        count++;
      }
      if (y > 2 * radius) {
        sum -= rows[(y - 2 * radius - 1) * width + x];
        count--;
      }
      if (y >= radius) result[(y - radius) * width + x] = sum / count;
    }
  }
  return result;
}

/** Smooths `source` but keeps the outlines that `guide` has. */
function guidedBlur(
  source: Float32Array,
  guide: Float32Array,
  width: number,
  height: number,
  radius: number,
): Float32Array {
  const blur = (values: Float32Array) => boxBlur(values, width, height, radius);
  const meanGuide = blur(guide);
  const meanSource = blur(source);
  const both = blur(source.map((value, i) => value * guide[i]));
  const squares = blur(guide.map((value) => value * value));
  const slope = both.map(
    (value, i) =>
      (value - meanGuide[i] * meanSource[i]) /
      (squares[i] - meanGuide[i] * meanGuide[i] + 0.004),
  );
  const offset = slope.map((value, i) => meanSource[i] - value * meanGuide[i]);
  const meanSlope = blur(slope);
  const meanOffset = blur(offset);
  return guide.map((value, i) => meanSlope[i] * value + meanOffset[i]);
}

/** Stretches the values so that nearly all of them are between 0 and 1. */
function spread(values: Float32Array): Float32Array {
  const sorted = Float32Array.from(values).sort();
  const low = sorted[Math.floor(sorted.length * 0.1)];
  const high = sorted[Math.floor(sorted.length * 0.96)];
  const range = high - low;
  return values.map((value) =>
    range > 1e-4 ? clamp((value - low) / range) : 0,
  );
}

/** Takes RGBA pixels and answers with one byte each: 0 is far, 255 is near. */
export function estimateDepth(
  pixels: ArrayLike<number>,
  width: number,
  height: number,
): Uint8ClampedArray {
  const size = width * height;
  const light = new Float32Array(size);
  const red = new Float32Array(size);
  const blue = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const r = pixels[i * 4] / 255;
    const g = pixels[i * 4 + 1] / 255;
    const b = pixels[i * 4 + 2] / 255;
    light[i] = 0.3 * r + 0.59 * g + 0.11 * b;
    red[i] = r - light[i];
    blue[i] = b - light[i];
  }

  // The colours along the top and sides, which are usually the background.
  const edge: number[] = [];
  for (let y = 0; y < height * 0.8; y += 8) {
    edge.push(y * width + 1, (y + 1) * width - 2);
  }
  for (let x = 0; x < width; x += 8) edge.push(width + x);

  // Every second pixel is enough, because the result is blurred anyway.
  const difference = new Float32Array(size);
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = y * width + x;
      // One odd pixel at the edge should not hide what stands in the middle,
      // so the third nearest colour counts.
      let first = 9;
      let second = 9;
      let third = 9;
      for (const j of edge) {
        const l = light[i] - light[j];
        const r = red[i] - red[j];
        const b = blue[i] - blue[j];
        const distance = l * l + 2.5 * (r * r + b * b);
        if (distance < first) {
          third = second;
          second = first;
          first = distance;
        } else if (distance < second) {
          third = second;
          second = distance;
        } else if (distance < third) third = distance;
      }
      const value = Math.sqrt(third);
      difference[i] = value;
      if (x + 1 < width) difference[i + 1] = value;
      if (y + 1 < height) {
        difference[i + width] = value;
        if (x + 1 < width) difference[i + width + 1] = value;
      }
    }
  }

  const detail = new Float32Array(size);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      detail[i] = Math.hypot(
        light[i + 1] - light[i - 1],
        light[i + width] - light[i - width],
      );
    }
  }

  const unusual = spread(boxBlur(difference, width, height, 3));
  const busy = spread(boxBlur(detail, width, height, 5));
  const near = new Float32Array(size);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const dx = (x / width - 0.5) / 0.36;
      const dy = (y / height - 0.54) / 0.4;
      const middle = Math.exp(-0.5 * (dx * dx + dy * dy));
      near[i] = (0.5 * unusual[i] + 0.5 * busy[i]) * (0.25 + 0.75 * middle);
    }
  }

  const outlined = guidedBlur(spread(near), light, width, height, 7);
  const result = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const y = Math.floor(i / width) / height;
    const ground = 0.05 + 0.5 * smooth(0.68, 1, y);
    result[i] = Math.max(ground, 0.05 + 0.75 * smooth(0.12, 0.95, outlined[i]));
  }
  return Uint8ClampedArray.from(
    boxBlur(result, width, height, 2),
    (value) => value * 255,
  );
}
