import { describe, expect, it } from "vitest";
import { offlineStoryboard } from "@/lib/ai/offline";
import { timeFromScript } from "@/lib/audio/align";
import { demoProjects, themeSample } from "@/lib/demos";
import { iconExists } from "@/lib/renderer/icons";
import { VideoProjectSchema } from "@/lib/schema";
import { THEMES } from "@/lib/themes/registry";

describe("demos and offline storyboard", () => {
  it.each(demoProjects().map((p) => [p.id, p] as const))("%s is valid, gap-free and uses real icons", (_id, p) => {
    expect(VideoProjectSchema.safeParse(p).success).toBe(true);
    expect(p.duration).toBeGreaterThan(25);
    expect(p.duration).toBeLessThan(75);
    p.scenes.forEach((s, i) => {
      expect(s.start).toBe(i ? p.scenes[i - 1].end : 0);
      expect(s.end - s.start, s.headline).toBeGreaterThan(1.8);
      expect(iconExists(s.icon), s.icon).toBe(true);
    });
    expect(p.scenes.at(-1)!.end).toBe(p.duration);
  });
  it.each(demoProjects().map((p) => [p.language, p] as const))("makes a varied storyboard with no AI (%s)", (_l, p) => {
    const scenes = offlineStoryboard(p.words, p.duration);
    expect(scenes.length).toBeGreaterThan(5);
    expect(new Set(scenes.map((s) => s.layout)).size).toBeGreaterThan(3);
    expect(scenes[0].layout).toBe("question-hook");
    expect(scenes.at(-1)!.layout).toBe("cta");
    scenes.forEach((s, i) => expect(s.start).toBe(i ? scenes[i - 1].end : 0));
    expect(scenes.at(-1)!.end).toBe(p.duration);
  });
  it("gathers numbered steps under the line that introduces them", () => {
    const t = timeFromScript("Why drink more water? Here is a simple plan. First, drink one glass when you wake up. Second, keep a bottle on your desk. Third, drink before every meal. Your brain is about 75% water. Follow for more.");
    const s = offlineStoryboard(t.words, t.duration);
    const steps = s.find((x) => x.layout === "steps");
    expect(steps?.headline).toBe("Here is a simple plan");
    expect(steps?.items).toEqual(["Drink one glass when you wake up", "Keep a bottle on your desk", "Drink before every meal"]);
    expect(s.find((x) => x.layout === "big-stat")?.stat?.value).toBe("75%");
    expect(s.map((x) => x.layout)).toEqual(["question-hook", "steps", "big-stat", "cta"]);
  });
  it("has a valid preview for every theme in both languages", () => {
    for (const t of THEMES) for (const l of ["en", "bn"] as const) expect(VideoProjectSchema.safeParse(themeSample(t, l)).success).toBe(true);
  });
});
