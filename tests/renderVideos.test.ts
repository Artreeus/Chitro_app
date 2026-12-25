import { beforeAll, describe, it } from "vitest";
import { timeFromScript } from "@/lib/audio/align";
import { themeSample } from "@/lib/demos";
import { CAPTION_STYLES, ENERGIES, type VideoProject } from "@/lib/schema";
import { TEMPLATES, templatePreview } from "@/lib/templates";
import { THEMES } from "@/lib/themes/registry";
import { draw } from "./drawFrame";
import { installCanvas } from "./fakeCanvas";

beforeAll(installCanvas);

describe("captions and starter videos on the canvas", () => {
  it("draws every caption style at every energy, in both languages", () => {
    const text = { en: "Here are a few extraordinarily long words, spoken quickly. Then a short one.", bn: "এখানে কয়েকটি বেশ লম্বা শব্দ আছে, দ্রুত বলা। তারপর একটি ছোট।" };
    for (const lang of ["en", "bn"] as const) {
      const { words, duration } = timeFromScript(text[lang]);
      for (const captionStyle of CAPTION_STYLES)
        for (const energy of ENERGIES)
          for (const aspect of ["9:16", "16:9", "1:1"] as const) {
            const s = themeSample(THEMES[0], lang, aspect);
            const p: VideoProject = { ...s, words, duration, scenes: [{ ...s.scenes[0], end: duration }], options: { ...s.options, captions: true, captionStyle, energy } };
            for (let t = 0; t < duration; t += 0.31) draw(p, t, captionStyle);
          }
    }
  });
  it.each(TEMPLATES.flatMap((t) => (["en", "bn"] as const).map((l) => [`${t.id} ${l}`, templatePreview(t, l)] as const)))("template %s plays in all three shapes", (_n, p) => {
    for (const aspect of ["9:16", "16:9", "1:1"] as const) for (let t = 0; t < p.duration; t += 0.57) draw({ ...p, aspect }, t);
  });
});
