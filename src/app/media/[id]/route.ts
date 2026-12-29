import { eq } from "drizzle-orm";
import { db } from "@/db";
import { uploadedImages } from "@/db/schema";
import { isValidUuid } from "@/features/cart/cart-cookie";

/** Serves an image an admin uploaded. Anyone may see it, like the store. */
export async function GET(_request: Request, ctx: RouteContext<"/media/[id]">) {
  const { id } = await ctx.params;
  const [image] = isValidUuid(id)
    ? await db
        .select()
        .from(uploadedImages)
        .where(eq(uploadedImages.id, id.trim()))
        .limit(1)
    : [];
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.contentType,
      // An image never changes: a new upload gets a new address.
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
