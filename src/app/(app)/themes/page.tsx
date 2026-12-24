import type { Metadata } from "next";
import { Suspense } from "react";
import { Themes } from "@/components/pages/Themes";

export const metadata: Metadata = {
  title: "54 motion graphics themes, 2D and 3D",
  description: "See your words in chrome, balloons, rickshaw art, neon, paper cutouts and 49 other looks. Every theme works in English and Bangla, and all of them are free.",
  alternates: { canonical: "/themes" },
  openGraph: { title: "54 motion graphics themes, 2D and 3D", description: "See your words in chrome, balloons, rickshaw art, neon, paper cutouts and 49 other looks. Every theme works in English and Bangla, and all of them are free.", url: "/themes", images: ["/og/en.jpg"] },
};
export default function ThemesPage() {
  return (
    <Suspense>
      <Themes />
    </Suspense>
  );
}
