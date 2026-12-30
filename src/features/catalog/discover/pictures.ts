import type { CategoryColor } from "@/db/schema";
import { DEPTH_HEIGHT, DEPTH_WIDTH, estimateDepth } from "./depth";
import type { DiscoverItem } from "./types";

/** Pictures and prints are made at this size, 3 by 4 like the posters. */
export const PICTURE_WIDTH = 600;
export const PICTURE_HEIGHT = 800;

export type Fonts = { display: string; body: string; spray: string };

/** The store's fonts under the names Next.js gave them, once they are ready. */
export async function loadFonts(element: Element): Promise<Fonts> {
  const style = getComputedStyle(element);
  const family = (name: string) =>
    style.getPropertyValue(name).trim() || "sans-serif";
  const fonts = {
    display: family("--font-lalezar-src"),
    body: family("--font-readex-src"),
    spray: family("--font-spray-src"),
  };
  await Promise.allSettled([
    document.fonts.load(`40px ${fonts.display}`, "عرض 0"),
    document.fonts.load(`700 40px ${fonts.body}`, "عرض V0"),
    document.fonts.load(`500 40px ${fonts.body}`, "عرض"),
    document.fonts.load(`40px ${fonts.spray}`, "GG"),
  ]);
  return fonts;
}

export function createSheet(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.textBaseline = "middle";
  return { canvas, context };
}

export async function loadImage(url: string): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/** Fills the box with the picture and cuts off what is too much, centred. */
export function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  // An SVG may not say how large it is. The ones in the store are 3 by 4.
  const fullWidth = image.naturalWidth || 3;
  const fullHeight = image.naturalHeight || 4;
  const scale = Math.max(width / fullWidth, height / fullHeight);
  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();
  context.drawImage(
    image,
    x + (width - fullWidth * scale) / 2,
    y + (height - fullHeight * scale) / 2,
    fullWidth * scale,
    fullHeight * scale,
  );
  context.restore();
}

const isArabic = (text: string) => /[\u0600-\u06ff]/.test(text);

/** The font for a game's name: the spray font has English letters only. */
export function gameFont(fonts: Fonts, text: string) {
  return isArabic(text) ? fonts.display : fonts.spray;
}

/** Splits a text into lines, smaller and smaller until few enough fit. */
export function fitLines(
  context: CanvasRenderingContext2D,
  text: string,
  {
    width,
    lines: most,
    from,
    to,
    font,
  }: {
    width: number;
    lines: number;
    from: number;
    to: number;
    font: (size: number) => string;
  },
): { lines: string[]; size: number } {
  let size = from;
  for (; ; size -= 2) {
    context.font = font(size);
    const lines = [""];
    for (const word of text.split(/\s+/)) {
      const longer = `${lines.at(-1)} ${word}`.trim();
      if (lines.at(-1) && context.measureText(longer).width > width) {
        lines.push(word);
      } else {
        lines[lines.length - 1] = longer;
      }
    }
    const fits =
      lines.length <= most &&
      lines.every((line) => context.measureText(line).width <= width);
    if (fits) return { lines, size };
    if (size - 2 < to) {
      const kept = lines.slice(0, most);
      let last = kept[kept.length - 1];
      while (last && context.measureText(`${last}…`).width > width) {
        last = last.slice(0, -1);
      }
      kept[kept.length - 1] = `${last.trimEnd()}…`;
      return { lines: kept, size };
    }
  }
}

/** The colours of `CATEGORY_COLORS`, for a canvas: the stamp and its text. */
export const STAMP_COLORS: Record<CategoryColor, [string, string]> = {
  brand: ["--brand", "--bone"],
  lilac: ["--lilac", "--ink"],
  bone: ["--bone", "--ink"],
  tag: ["--tag", "--ink"],
  ok: ["--ok", "--ink"],
  hot: ["--hot", "--ink"],
};

/** What stands in for the picture of a product that has none. */
export function drawPlaceholder(
  context: CanvasRenderingContext2D,
  color: (name: string) => string,
  fonts: Fonts,
  item: DiscoverItem,
) {
  const { width, height } = context.canvas;
  const back = context.createLinearGradient(0, 0, width, height);
  back.addColorStop(0, color("--brand"));
  back.addColorStop(1, color("--ink-2"));
  context.fillStyle = back;
  context.fillRect(0, 0, width, height);
  context.fillStyle = "rgba(244, 238, 225, 0.14)";
  for (let y = 0; y < height; y += 18) {
    for (let x = (y / 18) % 2 ? 9 : 0; x < width; x += 18) {
      context.beginPath();
      context.arc(x, y, 1 + 4 * (y / height), 0, 7);
      context.fill();
    }
  }
  const text = item.gameTitle || item.badge || item.name;
  const family = gameFont(fonts, text);
  const { lines, size } = fitLines(context, text, {
    width: width * 0.8,
    lines: 3,
    from: Math.round(width * 0.19),
    to: 24,
    font: (value) => `${value}px ${family}`,
  });
  context.fillStyle = color("--bone");
  context.textAlign = "center";
  for (const [index, line] of lines.entries()) {
    const offset = (index - (lines.length - 1) / 2) * size * 1.25;
    context.fillText(line, width / 2, height * 0.45 + offset);
  }
}

export type Picture = {
  canvas: HTMLCanvasElement;
  depth: HTMLCanvasElement;
  /** How much of the depth to use. A guess gets less than a map by hand. */
  strength: number;
  /** The strongest colour in the picture, each part from 0 to 1. */
  accent: [number, number, number];
};

/** The colour that stands out most, made bright enough to use as a light. */
export function findAccent(pixels: ArrayLike<number>): Picture["accent"] {
  const sum = [0, 0, 0];
  let total = 1e-6;
  for (let i = 0; i < pixels.length; i += 4) {
    const most = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
    const least = Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
    const weight = ((most - least) ** 2 * most) / 255;
    for (let part = 0; part < 3; part++) sum[part] += pixels[i + part] * weight;
    total += weight;
  }
  const mean = sum.map((value) => value / total);
  const least = Math.min(...mean) * 0.55;
  const range = Math.max(...mean) - least;
  // A black and white picture has no colour, so its light is white.
  if (range < 4) return [1, 1, 1];
  const [r, g, b] = mean.map((value) => Math.max(0, (value - least) / range));
  return [r, g, b];
}

function readSmall(source: HTMLCanvasElement, width: number, height: number) {
  const { context } = createSheet(width, height);
  context.drawImage(source, 0, 0, width, height);
  return context.getImageData(0, 0, width, height).data;
}

/** Loads a product's picture with its depth, or draws something instead. */
export async function loadPicture(
  item: DiscoverItem,
  color: (name: string) => string,
  fonts: Fonts,
): Promise<Picture> {
  const [image, map] = await Promise.all([
    item.picture ? loadImage(item.picture) : null,
    item.depth ? loadImage(item.depth) : null,
  ]);
  const { canvas, context } = createSheet(PICTURE_WIDTH, PICTURE_HEIGHT);
  if (image) {
    drawCover(context, image, 0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
  } else {
    drawPlaceholder(context, color, fonts, item);
  }

  const byHand = image !== null && map !== null;
  const depth = byHand
    ? createSheet(288, 384)
    : createSheet(DEPTH_WIDTH, DEPTH_HEIGHT);
  if (byHand) {
    depth.context.drawImage(map, 0, 0, 288, 384);
  } else {
    const guess = estimateDepth(
      readSmall(canvas, DEPTH_WIDTH, DEPTH_HEIGHT),
      DEPTH_WIDTH,
      DEPTH_HEIGHT,
    );
    const pixels = depth.context.createImageData(DEPTH_WIDTH, DEPTH_HEIGHT);
    for (let i = 0; i < guess.length; i++) {
      pixels.data.fill(guess[i], i * 4, i * 4 + 3);
      pixels.data[i * 4 + 3] = 255;
    }
    depth.context.putImageData(pixels, 0, 0);
  }

  return {
    canvas,
    depth: depth.canvas,
    strength: byHand ? 1 : 0.7,
    accent: findAccent(readSmall(canvas, 24, 32)),
  };
}
