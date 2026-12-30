import { describe, expect, it } from "vitest";
import { MAX_CAROUSEL } from "@/features/appearance/settings";
import { pickDiscoverProducts } from "./pick-products";

const product = (id: string, stock = 5) => ({ id, stock });
const ids = (list: { id: string }[]) => list.map(({ id }) => id);

describe("pickDiscoverProducts", () => {
  const store = [product("a"), product("b", 0), product("c"), product("d")];

  it("shows what the admin chose, in the admin's order", () => {
    expect(ids(pickDiscoverProducts(store, ["d", "a"]))).toEqual(["d", "a"]);
  });

  it("leaves out sold-out products and ones that left the store", () => {
    expect(ids(pickDiscoverProducts(store, ["gone", "b", "c"]))).toEqual(["c"]);
  });

  it("shows the first available ones when nothing chosen can be shown", () => {
    expect(ids(pickDiscoverProducts(store, []))).toEqual(["a", "c", "d"]);
    expect(ids(pickDiscoverProducts(store, ["b"]))).toEqual(["a", "c", "d"]);
  });

  it("stays within the limit", () => {
    const many = Array.from({ length: 30 }, (_, i) => product(String(i)));
    expect(pickDiscoverProducts(many, [])).toHaveLength(MAX_CAROUSEL);
    expect(pickDiscoverProducts([product("a", 0)], [])).toEqual([]);
  });
});
