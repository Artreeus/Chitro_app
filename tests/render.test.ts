import { beforeAll, describe, expect, it } from "vitest";
import { themeSample } from "@/lib/demos";
import { LAYOUTS, TRANSITIONS, type Aspect } from "@/lib/schema";
import { THEMES } from "@/lib/themes/registry";
import { draw } from "./drawFrame";
import { installCanvas } from "./fakeCanvas";

beforeAll(installCanvas);

describe("every picture the app can draw", () => {
  it.each(THEMES.map((t) => [t.id, t] as const))("%s draws every scene type", (_id, theme) => {
    for (const layout of LAYOUTS)
      for (const [lang, aspect] of [["en", "9:16"], ["bn", "16:9"], ["bn", "1:1"]] as [("en" | "bn"), Aspect][])
        for (const t of [0, 0.9, 4.2]) expect(draw(themeSample(theme, lang, aspect, layout), t, layout).texts.length, `${layout} ${aspect} at ${t}s shows no words`).toBeGreaterThan(0);
  });
  it.each(THEMES.map((t) => [t.id, t] as const))("%s changes scene in every way", (_id, theme) => {
    for (const cut of TRANSITIONS) for (const t of [2.2, 2.25, 2.4, 2.55, 2.75, 2.95]) draw(themeSample(theme, "en", "9:16", "hero-title", cut), t, cut);
  });
  it("draws the same frame twice in the same way", () => {
    for (const theme of THEMES) {
      const p = themeSample(theme, "en");
      // The first pass fills the text and backdrop caches.
      draw(p, 3.3);
      const a = draw(p, 3.3);
      const b = draw(p, 3.3);
      expect(b.calls).toBe(a.calls);
      expect(b.texts).toEqual(a.texts);
    }
  });
  it("survives empty scenes of every type", () => {
    for (const layout of LAYOUTS) {
      const s = themeSample(THEMES[0], "en");
      const bare = { ...s.scenes[0], layout, headline: "", subtitle: "", highlight: "", icon: "", items: [], itemIcons: [], bars: [], messages: [], stat: undefined, comparison: undefined, attribution: "", button: "", answer: -1 };
      for (const aspect of ["9:16", "16:9", "1:1"] as const) for (const t of [0, 1, 4]) draw({ ...s, aspect, scenes: [bare] }, t, layout);
    }
  });
});
