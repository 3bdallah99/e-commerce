import type { Metadata } from "next";
import { Cairo, JetBrains_Mono } from "next/font/google";
import { StoreFooter } from "@/features/catalog/store-footer";
import { StoreHeader } from "@/features/catalog/store-header";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
});

const monoTech = JetBrains_Mono({
  variable: "--font-mono-tech",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "بلاي فولت | شحن ألعاب، مفاتيح رقمية وتأجير حسابات",
    template: "%s | بلاي فولت",
  },
  description:
    "اشحن عملات فورتنايت والألعاب التنافسية فوراً، واشترِ أحدث الألعاب الرقمية، واستأجر الحسابات النادرة ومكتبات الألعاب بعملتك المحلية.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${monoTech.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col selection:bg-blue-500 selection:text-white">
        <StoreHeader />
        <div className="flex-1">{children}</div>
        <StoreFooter />
      </body>
    </html>
  );
}
