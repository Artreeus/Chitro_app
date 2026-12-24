import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { SiteHtml } from "@/components/site/Frame";
import { BASE } from "@/lib/site";

/** The Bangla letters, asked for together with the page. See Frame.tsx. */
const bangla = localFont({
  src: "../../../node_modules/@fontsource-variable/anek-bangla/files/anek-bangla-bengali-standard-normal.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-second",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-stretch", value: "75% 125%" },
    { prop: "unicode-range", value: "U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1" },
  ],
});

export const metadata: Metadata = BASE;
export const viewport: Viewport = { themeColor: "#041e19" };

export default function BanglaLayout({ children }: { children: ReactNode }) {
  return <SiteHtml lang="bn" font={bangla.variable}>{children}</SiteHtml>;
}
