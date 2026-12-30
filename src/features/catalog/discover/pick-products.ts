import { MAX_CAROUSEL } from "@/features/appearance/settings";

/**
 * The products of the "discover" section: the ones the admin chose, in that
 * order, or the first ones of the store. Sold-out ones wait until they are
 * back, and the section never stays empty because all of the chosen ones are.
 */
export function pickDiscoverProducts<T extends { id: string; stock: number }>(
  products: readonly T[],
  chosen: readonly string[],
): T[] {
  const available = products.filter(({ stock }) => stock > 0);
  const picked = chosen.flatMap(
    (id) => available.find((product) => product.id === id) ?? [],
  );
  return (picked.length > 0 ? picked : available).slice(0, MAX_CAROUSEL);
}
