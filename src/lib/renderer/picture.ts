import type { LayoutKind } from "../schema";

/** Scene types with room for a picture card. Everywhere else a picture goes behind the text. */
export function cardFits(layout: LayoutKind, w: number, h: number): boolean {
  if (layout === "hero-title") return true;
  if (layout === "cta" || layout === "social-post") return h >= w;
  return h > w && (layout === "big-stat" || layout === "question-hook");
}
