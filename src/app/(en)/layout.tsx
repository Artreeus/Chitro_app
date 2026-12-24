import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteHtml } from "@/components/site/Frame";
import { BASE } from "@/lib/site";

export const metadata: Metadata = BASE;
export const viewport: Viewport = { themeColor: "#041e19" };

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <SiteHtml lang="en">{children}</SiteHtml>;
}
