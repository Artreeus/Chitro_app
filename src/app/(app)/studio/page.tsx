import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";
import { PRIVATE } from "@/lib/site";

export const metadata: Metadata = { title: "Studio", ...PRIVATE };
export default function StudioPage() {
  return (
    <Suspense>
      <Studio />
    </Suspense>
  );
}
