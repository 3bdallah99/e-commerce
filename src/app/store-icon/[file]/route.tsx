import { ImageResponse } from "next/og";
import { PALETTES, type PaletteName } from "@/features/appearance/palettes";
import { markSvg } from "@/features/brand/mark-svg";

/** Another palette has another address, so this can be kept for a while. */
const CACHE = "public, max-age=86400";

/**
 * The store's own mark for browser tabs, such as `/store-icon/blue.svg`, and
 * as a PNG for phones, which do not take SVG.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/store-icon/[file]">,
) {
  const { file } = await ctx.params;
  const [name, type, ...rest] = file.split(".");
  if (!Object.hasOwn(PALETTES, name) || rest.length > 0) {
    return new Response("Not found", { status: 404 });
  }

  const svg = markSvg(name as PaletteName);
  if (type === "svg") {
    return new Response(svg, {
      headers: { "Content-Type": "image/svg+xml", "Cache-Control": CACHE },
    });
  }
  if (type !== "png") return new Response("Not found", { status: 404 });

  return new ImageResponse(
    // biome-ignore lint/performance/noImgElement: drawn into a picture, not a page
    <img
      alt=""
      width={180}
      height={180}
      src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`}
    />,
    { width: 180, height: 180, headers: { "Cache-Control": CACHE } },
  );
}
