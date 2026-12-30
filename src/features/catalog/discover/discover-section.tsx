import type { HomeSection, Identity } from "@/features/appearance/settings";
import { type Currency, convertFromBase, formatMoney } from "@/lib/money";
import { smallPicture } from "../product-picture";
import type { CatalogProduct } from "../queries";
import { stockLabel } from "../stock-badge";
import { depthMapFor } from "./depth-maps";
import { DiscoverStage } from "./discover-stage";
import { pickDiscoverProducts } from "./pick-products";

/**
 * Offers that customers find by playing: a wall to search with a torch on large
 * screens, and a card to spin with a finger on phones.
 */
export function DiscoverSection({
  section,
  products,
  chosen,
  identity,
  currency,
  rate,
}: {
  section: HomeSection;
  products: readonly CatalogProduct[];
  /** Ids the admin chose; empty for the first products of the store. */
  chosen: readonly string[];
  identity: Pick<Identity, "logoUrl" | "palette">;
  currency: Currency;
  rate: number;
}) {
  const items = pickDiscoverProducts(products, chosen).map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    gameTitle: product.gameTitle,
    platform: product.platform,
    duration: product.rentalDuration,
    delivery: product.deliveryLabel,
    availability: stockLabel(product.stock),
    price: formatMoney(convertFromBase(product.priceMinor, rate), currency),
    badge: product.category.badge,
    badgeColor: product.category.color,
    ctaLabel: product.category.ctaLabel,
    picture: product.imageUrl && smallPicture(product.imageUrl),
    depth: depthMapFor(product.imageUrl),
  }));
  if (items.length === 0) return null;

  return (
    <DiscoverStage
      items={items}
      title={section.title}
      text={section.text}
      logo={identity.logoUrl ?? `/store-icon/${identity.palette}.svg`}
    />
  );
}
