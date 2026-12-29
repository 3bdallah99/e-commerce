import { describe, expect, it } from "vitest";
import { detectImageType, readLimited } from "./product-images";

const ascii = (text: string) => new TextEncoder().encode(text);

describe("detectImageType", () => {
  it("recognises PNG, JPEG and WebP by their content", () => {
    expect(
      detectImageType(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]),
      ),
    ).toBe("image/png");
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "image/jpeg",
    );
    expect(detectImageType(ascii("RIFF1234WEBPVP8 "))).toBe("image/webp");
  });

  it.each([
    "",
    "<svg onload='x'>",
    "<!doctype html>",
    "RIFF1234WAVE",
    "GIF89a",
  ])("refuses %j", (text) => {
    expect(detectImageType(ascii(text))).toBeNull();
  });
});

describe("readLimited", () => {
  const body = (text: string) => new Response(text).body;

  it("reads up to the limit and refuses more", async () => {
    expect((await readLimited(body("12345"), 5))?.toString()).toBe("12345");
    expect(await readLimited(body("123456"), 5)).toBeNull();
    expect((await readLimited(null, 5))?.length).toBe(0);
  });
});
