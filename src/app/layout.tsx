import type { Metadata, Viewport } from "next";
import { Lalezar, Readex_Pro, Rubik_Spray_Paint } from "next/font/google";
import { storeMetadata } from "@/features/appearance/metadata";
import { PALETTES, paletteStyle } from "@/features/appearance/palettes";
import { getStoreSettings } from "@/features/appearance/queries";
import "./globals.css";

const readex = Readex_Pro({
  variable: "--font-readex-src",
  subsets: ["arabic", "latin"],
});

const lalezar = Lalezar({
  variable: "--font-lalezar-src",
  subsets: ["arabic", "latin"],
  weight: "400",
});

const spray = Rubik_Spray_Paint({
  variable: "--font-spray-src",
  subsets: ["latin"],
  weight: "400",
});

export async function generateMetadata(): Promise<Metadata> {
  const { identity } = await getStoreSettings();
  return storeMetadata(identity);
}

export async function generateViewport(): Promise<Viewport> {
  const { identity } = await getStoreSettings();
  return { themeColor: PALETTES[identity.palette].ink };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { identity } = await getStoreSettings();
  return (
    <html
      lang="ar"
      dir="rtl"
      style={paletteStyle(identity.palette)}
      className={`${readex.variable} ${lalezar.variable} ${spray.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
