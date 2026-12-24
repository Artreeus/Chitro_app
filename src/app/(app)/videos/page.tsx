import type { Metadata } from "next";
import { Videos } from "@/components/pages/Videos";
import { PRIVATE } from "@/lib/site";

export const metadata: Metadata = { title: "My videos", ...PRIVATE };
export default function VideosPage() {
  return <Videos />;
}
