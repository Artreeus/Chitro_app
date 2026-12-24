import { Landing, landingMeta } from "@/components/site/Landing";
import { seo } from "@/lib/site";

export const metadata = seo({ lang: "en", path: "/", ...landingMeta.en });
export default function Page() {
  return <Landing lang="en" />;
}
