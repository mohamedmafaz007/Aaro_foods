import type { Metadata } from "next";
import localFont from "next/font/local";
import { GrainPour } from "@/components/navigation/GrainPour";
import "./globals.css";

/* The fonts are part of the project, so a build never waits for, or fails on, Google Fonts. */
const cormorant = localFont({
  src: [
    { path: "./fonts/cormorant-garamond.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/cormorant-garamond-italic.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-cormorant",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const manrope = localFont({
  src: "./fonts/manrope.woff2",
  weight: "400 700",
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
