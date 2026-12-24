import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page not found" };
/** The app and the two languages of the site have frames of their own, so unknown addresses end here. */
export default function Missing() {
  notFound();
}
