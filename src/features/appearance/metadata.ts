import type { Metadata } from "next";
import { DEFAULT_SETTINGS, type Identity } from "./settings";

/** The picture that comes with the app, which has the first name written on it. */
const DEFAULT_SHARE_IMAGE = {
  url: "/brand/share.png",
  width: 1200,
  height: 630,
};

/** What browser tabs, search engines and shared links show about the store. */
export function storeMetadata(identity: Identity): Metadata {
  const { name, headline, description, palette } = identity;
  const title = headline ? `${name} | ${headline}` : name;
  const icon = identity.iconUrl ?? `/store-icon/${palette}.svg`;

  // After a new name the picture with the old one would be wrong.
  const shareImage =
    identity.shareImageUrl ??
    (name === DEFAULT_SETTINGS.identity.name
      ? DEFAULT_SHARE_IMAGE
      : identity.logoUrl);
  const images = shareImage ? [shareImage] : undefined;

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    ),
    title: { default: title, template: `%s | ${name}` },
    description,
    applicationName: name,
    icons: {
      icon,
      apple: identity.iconUrl ?? `/store-icon/${palette}.png`,
    },
    openGraph: {
      type: "website",
      locale: "ar_SA",
      siteName: name,
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
