import type { Metadata, Viewport } from "next";
import { Lalezar, Readex_Pro, Rubik_Spray_Paint } from "next/font/google";
import { StoreFooter } from "@/features/catalog/store-footer";
import { StoreHeader } from "@/features/catalog/store-header";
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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: {
    default: "بلاي فولت | شحن ألعاب، مفاتيح رقمية وتأجير حسابات",
    template: "%s | بلاي فولت",
  },
  description:
    "بلاي فولت: اشحن عملات فورتنايت وببجي موبايل وموبايل ليجندز فوراً، واشترِ الألعاب الرقمية، واستأجر الحسابات بعملتك المحلية.",
  applicationName: "بلاي فولت",
  openGraph: {
    type: "website",
    locale: "ar_SA",
    siteName: "بلاي فولت",
    title: "بلاي فولت | شحن ألعاب، مفاتيح رقمية وتأجير حسابات",
    description:
      "بلاي فولت: اشحن عملات فورتنايت وببجي موبايل وموبايل ليجندز فوراً، واشترِ الألعاب الرقمية، واستأجر الحسابات بعملتك المحلية.",
  },
  twitter: {
    card: "summary_large_image",
    title: "بلاي فولت | شحن ألعاب، مفاتيح رقمية وتأجير حسابات",
    description:
      "بلاي فولت: اشحن عملات فورتنايت وببجي موبايل وموبايل ليجندز فوراً، واشترِ الألعاب الرقمية، واستأجر الحسابات بعملتك المحلية.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0914",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${readex.variable} ${lalezar.variable} ${spray.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col pb-16 lg:pb-0">
        <StoreHeader />
        <div className="flex-1">{children}</div>
        <StoreFooter />
      </body>
    </html>
  );
}
