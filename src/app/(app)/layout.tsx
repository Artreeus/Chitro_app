import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Shell } from "@/components/shell/Shell";
import { BASE } from "@/lib/site";
import { CALM_FIRST } from "@/lib/ui/calmFirst";
import "../globals.css";

export const metadata: Metadata = BASE;
export const viewport: Viewport = { themeColor: "#041e19" };

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: CALM_FIRST }} />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
