import type { Metadata } from "next";
import { Suspense } from "react";
import { Templates } from "@/components/pages/Templates";

export const metadata: Metadata = {
  title: "42 free motion graphics video templates",
  description: "Ready animated videos to make your own: lucky wheels, quizzes, 3D stories, sales, weddings, Eid, recipes and more, in English and Bangla. Change the words, export an MP4 without a watermark.",
  alternates: { canonical: "/templates" },
  openGraph: { title: "42 free motion graphics video templates", description: "Ready animated videos to make your own: lucky wheels, quizzes, 3D stories, sales, weddings, Eid, recipes and more, in English and Bangla. Change the words, export an MP4 without a watermark.", url: "/templates", images: ["/og/en.jpg"] },
};
export default function TemplatesPage() {
  return (
    <Suspense>
      <Templates />
    </Suspense>
  );
}
