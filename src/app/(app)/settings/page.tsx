import type { Metadata } from "next";
import { SettingsPage } from "@/components/pages/Settings";
import { PRIVATE } from "@/lib/site";

export const metadata: Metadata = { title: "Settings", ...PRIVATE };
export default function Settings() {
  return <SettingsPage />;
}
