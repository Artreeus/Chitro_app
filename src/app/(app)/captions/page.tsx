import type { Metadata } from "next";
import { CaptionsPage } from "@/components/pages/Captions";
import { PRIVATE } from "@/lib/site";

export const metadata: Metadata = { title: "Captions and thumbnails", ...PRIVATE };
export default function Captions() {
  return <CaptionsPage />;
}
