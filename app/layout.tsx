import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { GrainPour } from "@/components/navigation/GrainPour";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

/** Vercel tells the build which address the site will have. */
const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(HOST ? `https://${HOST}` : "http://localhost:3000"),
  title: "Aaro Foods — Healthy Food Healthy Today | Wholesome Flours, Rice & Millets",
  description:
    "Discover Aaro Foods' complete 24-product pantry range of everyday staples, heirloom traditional rice flours, and nutritious millet varieties crafted for daily kitchens.",
  keywords: [
    "Aaro Foods",
    "Rice Flour",
    "Ragi Flour",
    "High Protein Atta",
    "Traditional Rice Flours",
    "Millet Flours",
    "Healthy Food Healthy Today",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-[#FAF5E9] text-[#1E2A20] antialiased selection:bg-[#D6A342]/30 selection:text-[#123D28]">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('[data-aaro-skip]')&&!document.documentElement.dataset.splashLive){document.documentElement.dataset.splashSkipped='1';}},true);})();`,
          }}
        />
        {children}
        <GrainPour />
      </body>
    </html>
  );
}
