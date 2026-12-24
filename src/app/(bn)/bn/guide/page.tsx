import { Guide, guideMeta } from "@/components/site/Guide";
import { seo } from "@/lib/site";

export const metadata = seo({ lang: "bn", path: "/guide", ...guideMeta.bn });
export default function Page() {
  return <Guide lang="bn" />;
}
