import { KeyGuide, keyMeta } from "@/components/site/KeyGuide";
import { seo } from "@/lib/site";

export const metadata = seo({ lang: "bn", path: "/guide/cloudflare-key", ...keyMeta.bn });
export default function Page() {
  return <KeyGuide lang="bn" />;
}
