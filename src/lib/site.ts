import type { Metadata } from "next";
import { APP } from "./brand";
import type { Lang } from "./words";

/** The public address of the site. Search engines need full addresses, so set it before building. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/+$/, "");
export const url = (path: string) => `${SITE}${path === "/" ? "" : path}`;

/** Pages that exist in both languages. English lives at the path itself, Bangla under /bn. */
export const PAGES = ["/", "/guide", "/guide/cloudflare-key"] as const;
export type PagePath = (typeof PAGES)[number];
export const at = (lang: Lang, path: PagePath) => (lang === "en" ? path : path === "/" ? "/bn" : `/bn${path}`);

export const CF = {
  signUp: "https://dash.cloudflare.com/sign-up",
  workersAi: "https://dash.cloudflare.com/?to=/:account/ai/workers-ai",
  tokens: "https://dash.cloudflare.com/profile/api-tokens",
  docs: "https://developers.cloudflare.com/workers-ai/get-started/rest-api/",
  pricing: "https://developers.cloudflare.com/workers-ai/platform/pricing/",
} as const;

interface Seo {
  lang: Lang;
  path: PagePath;
  title: string;
  description: string;
}
/** Title, description, canonical address, both languages and the link preview of one page. */
export function seo({ lang, path, title, description }: Seo): Metadata {
  const image = { url: `/og/${lang}.jpg`, width: 1200, height: 630, alt: title };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: at(lang, path), languages: { en: path, bn: at("bn", path), "x-default": path } },
    openGraph: { type: "website", siteName: APP.name, title, description, url: at(lang, path), locale: lang === "bn" ? "bn_BD" : "en_US", alternateLocale: lang === "bn" ? "en_US" : "bn_BD", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** What every page shares, whichever frame it has. */
export const BASE: Metadata = {
  metadataBase: new URL(SITE),
  applicationName: APP.name,
  title: { default: `${APP.name}: free motion graphics video maker`, template: `%s · ${APP.name}` },
  description: "Turn a sentence, a script or a voiceover into an animated video in English or Bangla. Free, private, and made in your browser.",
  formatDetection: { telephone: false },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined, other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined },
};
/** Pages that only make sense for the person using them stay out of search results. */
export const PRIVATE: Metadata = { robots: { index: false, follow: true } };
