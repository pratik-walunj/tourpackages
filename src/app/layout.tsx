import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITE_URL } from "@/config/site";
import { getSettings } from "@/lib/settings";
import "./globals.css";

// Bundled with the project, so builds do not depend on Google Fonts. Licence: src/app/fonts/OFL.txt
const manrope = localFont({ src: "./fonts/manrope-latin.woff2", variable: "--font-manrope", weight: "200 800", display: "swap" });
/** Adds the rupee sign and accented letters. Downloaded only by pages that use them. */
const manropeExt = localFont({ src: "./fonts/manrope-latin-ext.woff2", variable: "--font-manrope-ext", weight: "200 800", display: "swap", preload: false, adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+1E00-1E9F, U+20A0-20C0" }] });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: s.name, template: `%s | ${s.name}` },
    description: s.tagline,
    applicationName: s.name,
    formatDetection: { telephone: false },
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined, other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined },
  };
}
export const viewport: Viewport = { themeColor: "#0f2742", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${manropeExt.variable} ${manrope.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
