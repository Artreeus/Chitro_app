import type { MetadataRoute } from "next";
import { url } from "@/lib/site";

// Written once, while the app is built.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  // Personal pages carry their own "noindex", and a crawler can only read that if it may open them.
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/"] }, sitemap: url("/sitemap.xml") };
}
