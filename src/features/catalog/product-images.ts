/** Below the 4.5 MB request limit that some hosts have. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** The main image and the extra ones together. */
export const MAX_PRODUCT_IMAGES = 8;

/**
 * Tells the type of an uploaded image from its first bytes, because the name
 * and type a browser sends can be anything. SVG is left out on purpose: it can
 * hold scripts.
 */
export function detectImageType(bytes: Uint8Array): string | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte);

  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  // "RIFF", four bytes of size, then "WEBP"
  if (
    startsWith([0x52, 0x49, 0x46, 0x46]) &&
    startsWith([0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return null;
}

/** Reads a request body, giving up as soon as it is larger than `max` bytes. */
export async function readLimited(
  body: ReadableStream<Uint8Array> | null,
  max: number,
): Promise<Buffer | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
