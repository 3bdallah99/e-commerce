import { MAX_IMAGE_BYTES } from "@/features/catalog/product-images";

/** Sharp on large screens without slowing the store down on phones. */
const MAX_SIDE = 1600;
const ICON_SIDE = 192;

function toBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, 0.86),
  );
}

function hasTransparency(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas;
  const { data } = context.getImageData(0, 0, width, height);
  for (let alpha = 3; alpha < data.length; alpha += 4) {
    if (data[alpha] < 255) return true;
  }
  return false;
}

type ShrinkOptions = {
  maxSide?: number;
  /** Uses PNG or JPEG, for places outside the store that may not know WebP. */
  portable?: boolean;
};

/**
 * Makes a photo smaller in the browser before it is sent. This also turns it
 * the right way up and drops hidden details such as where it was taken.
 */
async function shrink(
  file: File,
  { maxSide = MAX_SIDE, portable = false }: ShrinkOptions = {},
): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Safari cannot write WebP and answers with a PNG, which is several times
  // larger for a photo. Only a picture with see-through parts needs to be one.
  const blob = await toBlob(canvas, portable ? "image/png" : "image/webp");
  const fits = blob !== null && blob.size <= MAX_IMAGE_BYTES;
  if (fits && (blob.type === "image/webp" || hasTransparency(context))) {
    return blob;
  }

  // JPEG has no transparency and would show those parts in black.
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return toBlob(canvas, "image/jpeg");
}

/** The whole picture in the middle of a small see-through square. */
async function squareIcon(file: File): Promise<Blob | null> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const canvas = document.createElement("canvas");
  canvas.width = ICON_SIDE;
  canvas.height = ICON_SIDE;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const scale = ICON_SIDE / Math.max(bitmap.width, bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    (ICON_SIDE - width) / 2,
    (ICON_SIDE - height) / 2,
    width,
    height,
  );
  bitmap.close();
  return toBlob(canvas, "image/png");
}

type UploadResult = { url: string } | { error: string };

async function send(
  file: File,
  prepare: (file: File) => Promise<Blob | null>,
): Promise<UploadResult> {
  let image: Blob | null;
  try {
    image = await prepare(file);
  } catch {
    image = null;
  }
  if (!image) {
    return {
      error: `تعذّر فتح «${file.name}». استخدم صورة PNG أو JPG أو WebP.`,
    };
  }

  try {
    const response = await fetch("/api/admin/images", {
      method: "POST",
      headers: { "Content-Type": image.type },
      body: image,
    });
    const result = await response.json();
    return response.ok ? { url: result.url } : { error: result.error };
  } catch {
    return { error: `تعذّر رفع «${file.name}». تحقق من الاتصال وحاول مجدداً.` };
  }
}

export function uploadImage(
  file: File,
  options?: ShrinkOptions,
): Promise<UploadResult> {
  return send(file, (original) => shrink(original, options));
}

/** Uploads a logo, and once more as a square icon for browser tabs. */
export async function uploadLogo(
  file: File,
): Promise<{ url: string; iconUrl: string } | { error: string }> {
  const logo = await uploadImage(file, { maxSide: 512, portable: true });
  if ("error" in logo) return logo;
  const icon = await send(file, squareIcon);
  return "error" in icon ? icon : { url: logo.url, iconUrl: icon.url };
}
