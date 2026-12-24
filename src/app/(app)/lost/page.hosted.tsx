import type { Metadata } from "next";
import { Lost } from "@/components/shell/Lost";

/** Only in the version made of ready files. `scripts/host.mjs` turns it into 404.html. */
export const metadata: Metadata = { title: "Page not found", robots: { index: false } };
export default function LostPage() {
  return <Lost />;
}
