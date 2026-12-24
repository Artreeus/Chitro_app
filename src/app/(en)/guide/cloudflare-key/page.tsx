import { KeyGuide, keyMeta } from "@/components/site/KeyGuide";
import { seo } from "@/lib/site";

export const metadata = seo({ lang: "en", path: "/guide/cloudflare-key", ...keyMeta.en });
export default function Page() {
  return <KeyGuide lang="en" />;
}
