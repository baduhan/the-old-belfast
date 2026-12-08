import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const serif = Cormorant_Garamond({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["500", "600", "700"], style: ["normal", "italic"], variable: "--font-serif" });
const sans = Manrope({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "The Old Belfast · Mekânı Keşfet",
  description: "İnteraktif pub sahnesi: masaya yaklaşın, ürünleri keşfedin, sepete ekleyin.",
};
export const viewport: Viewport = { themeColor: "#0a0705", viewportFit: "cover", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${serif.variable} ${sans.variable}`}>
      <body className="grain font-sans">{children}</body>
    </html>
  );
}
