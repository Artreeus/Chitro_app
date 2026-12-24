import type { Metadata } from "next";
import { Home } from "@/components/pages/Home";
import { PRIVATE } from "@/lib/site";

export const metadata: Metadata = { title: "Studio home", ...PRIVATE };
export default function HomePage() {
  return <Home />;
}
