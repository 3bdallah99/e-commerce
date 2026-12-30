import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { depthMapFor } from "./depth-maps";

describe("depthMapFor", () => {
  it("only names maps that are there, and uses all of them", () => {
    const pictures = readdirSync("public/products").map(
      (file) => `/products/${file}`,
    );
    const maps = pictures.flatMap((picture) => depthMapFor(picture) ?? []);
    for (const map of maps) expect(existsSync(`public${map}`)).toBe(true);
    expect(maps).toHaveLength(readdirSync("public/products/depth").length);
  });

  it("leaves uploaded pictures and missing ones to the guess", () => {
    expect(depthMapFor(null)).toBeNull();
    expect(
      depthMapFor("/media/11111111-1111-4111-8111-111111111111"),
    ).toBeNull();
    expect(depthMapFor("/products/other/ea-sports-fc.jpg")).toBeNull();
  });
});
