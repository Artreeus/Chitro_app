import type { MetadataRoute } from "next";
import { landingMeta } from "@/components/site/Landing";
import { PAGES, at, url } from "@/lib/site";
import type { Lang } from "@/lib/words";

/** When the words on these pages last changed. A date that moves on every build would mean nothing. */
const CHANGED = "2026-12-24";

// Written once, while the app is built.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const both = PAGES.flatMap((p) =>
    (["en", "bn"] as Lang[]).map((lang) => ({
      url: url(at(lang, p)),
      lastModified: CHANGED,
      alternates: { languages: { en: url(p), bn: url(at("bn", p)), "x-default": url(p) } },
      ...(p === "/" ? { images: [url(`/og/${lang}.jpg`)], videos: [{ title: lang === "bn" ? "৩০ সেকেন্ডে চিত্র" : "Chitro in 30 seconds", thumbnail_loc: url(`/media/chitro-${lang}-16x9.jpg`), description: landingMeta[lang].description, content_loc: url(`/media/chitro-${lang}-16x9.mp4`), duration: 30, family_friendly: "yes" as const }] } : {}),
    })),
  );
  return [...both, ...["/templates", "/themes"].map((p) => ({ url: url(p), lastModified: CHANGED }))];
}
