import { Guide, guideMeta } from "@/components/site/Guide";
import { seo } from "@/lib/site";

export const metadata = seo({ lang: "en", path: "/guide", ...guideMeta.en });
export default function Page() {
  return <Guide lang="en" />;
}
