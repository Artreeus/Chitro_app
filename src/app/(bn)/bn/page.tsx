import { Landing, landingMeta } from "@/components/site/Landing";
import { seo } from "@/lib/site";

export const metadata = seo({ lang: "bn", path: "/", ...landingMeta.bn });
export default function Page() {
  return <Landing lang="bn" />;
}
