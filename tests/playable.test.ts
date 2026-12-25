import { beforeAll, describe, expect, it } from "vitest";
import { themeSample } from "@/lib/demos";
import { isInteractive, newPlay } from "@/lib/play/state";
import { renderFrame } from "@/lib/renderer/renderFrame";
import { DIMENSIONS, LAYOUTS } from "@/lib/schema";
import { THEMES, getTheme } from "@/lib/themes/registry";
import { fakeContext, installCanvas } from "./fakeCanvas";

beforeAll(installCanvas);

describe("playable scenes on the canvas", () => {
  it("shows a place to tap for every choice, inside the frame, in every shape", () => {
    for (const theme of [THEMES[0], getTheme("neo-brutalist"), getTheme("golden-stage")])
      for (const layout of LAYOUTS)
        for (const aspect of ["9:16", "16:9", "1:1"] as const) {
          const p = themeSample(theme, "en", aspect, layout);
          const s = { ...p.scenes[0], url: "example.com" };
          const play = newPlay(4.4);
          const { w, h } = DIMENSIONS[aspect];
          renderFrame(fakeContext(w, h), { ...p, scenes: [s] }, theme, 4.4, { play });
          const want = { quiz: 3, choice: 3, "flip-cards": 3, "before-after": 1, cta: 1, "price-card": 1, wheel: 1, "gift-box": 3, carousel: 3, cube: 3 }[layout as string] ?? 0;
          expect(play.hits.length, `${layout} ${aspect}`).toBe(want);
          expect(isInteractive(s)).toBe(want > 0);
          for (const x of play.hits) expect(x.x > -1 && x.y > -1 && x.x + x.w < w + 1 && x.y + x.h < h + 1 && x.label.length > 0, `${layout} ${aspect} ${JSON.stringify(x)}`).toBe(true);
        }
  });
  it.each(["quiz", "choice", "flip-cards", "before-after", "wheel", "gift-box", "carousel", "cube"] as const)("draws every state a viewer can reach in a %s", (layout) => {
    for (const theme of THEMES) {
      const p = themeSample(theme, "bn", "9:16", layout);
      const id = p.scenes[0].id;
      for (const since of [0, 0.2, 0.6, 3, 4.2])
        for (const index of [0, 1]) {
          const play = { ...newPlay(9), picks: { [id]: { index, at: 9 - since } }, flips: { [id]: { [index]: since ? 9 - since : -9 } }, slides: { [id]: index }, turns: { [id]: { from: index, to: index - 1.4, at: 9 - since } }, from: null };
          const ctx = fakeContext(1080, 1920);
          renderFrame(ctx, p, theme, 4, { play });
          expect(ctx.depth).toBe(0);
        }
    }
  });
});
