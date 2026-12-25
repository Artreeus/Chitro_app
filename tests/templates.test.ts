import { describe, expect, it } from "vitest";
import { offlineStoryboard } from "@/lib/ai/offline";
import { scenesFromJson } from "@/lib/ai/scenes";
import { timeFromScript } from "@/lib/audio/align";
import { iconExists } from "@/lib/renderer/icons";
import { VideoProjectSchema } from "@/lib/schema";
import { scenesToJson } from "@/lib/studio/json";
import { TEMPLATES, projectFromTemplate, templatePreview } from "@/lib/templates";
import { THEMES } from "@/lib/themes/registry";

const ALL = TEMPLATES.flatMap((t) => (["en", "bn"] as const).map((l) => [`${t.id} ${l}`, t, l] as const));

describe("starter videos", () => {
  it.each(ALL)("%s is valid, gap-free, readable and uses real icons", (_n, t, lang) => {
    const p = templatePreview(t, lang);
    expect(VideoProjectSchema.safeParse(p).error?.issues ?? []).toEqual([]);
    expect(THEMES.some((x) => x.id === t.themeId), t.themeId).toBe(true);
    expect(p.duration).toBeGreaterThan(12);
    expect(p.duration).toBeLessThan(62);
    expect(p.scenes[t.cover]).toBeTruthy();
    p.scenes.forEach((s, i) => {
      expect(s.start).toBe(i ? p.scenes[i - 1].end : 0);
      expect(s.end - s.start, `${s.headline} is on screen too briefly`).toBeGreaterThan(1.3);
      expect(iconExists(s.icon), `icon ${s.icon}`).toBe(true);
      for (const x of s.itemIcons) expect(iconExists(x), `icon ${x}`).toBe(true);
      if (s.itemIcons.length) expect(s.itemIcons.length).toBe(s.items.length);
      if (s.answer >= 0) expect(s.items[s.answer]).toBeTruthy();
      if (s.highlight && s.layout !== "kinetic-text") expect(s.headline.normalize("NFC"), s.headline).toContain(s.highlight.normalize("NFC"));
      if (lang === "bn") expect(`${s.headline}${s.items.join("")}${s.comparison?.leftTitle ?? ""}`).toMatch(/[\u0980-\u09FF]/);
    });
    expect(p.scenes.at(-1)!.end).toBe(p.duration);
    expect(new Set(p.scenes.map((s) => s.layout)).size).toBeGreaterThan(2);
  });
  it("has the same scenes in both languages", () => {
    for (const t of TEMPLATES) expect(t.bn.scenes.map((s) => [s.layout, s.transition, s.icon, s.answer]), t.id).toEqual(t.en.scenes.map((s) => [s.layout, s.transition, s.icon, s.answer]));
  });
  it("gives every copy ids of its own", () => {
    const a = projectFromTemplate(TEMPLATES[0], "en");
    const b = projectFromTemplate(TEMPLATES[0], "en");
    expect(a.id).not.toBe(b.id);
    expect(new Set([...a.scenes, ...b.scenes].map((s) => s.id)).size).toBe(a.scenes.length * 2);
  });
  it.each(ALL)("%s survives a round trip through JSON", (_n, t, lang) => {
    const p = templatePreview(t, lang);
    const back = scenesFromJson(JSON.parse(scenesToJson(p.scenes)), { duration: p.duration, words: p.words }).scenes;
    expect(back.map((s) => [s.layout, s.headline, s.items, s.itemIcons, s.answer, s.stat?.value])).toEqual(p.scenes.map((s) => [s.layout, s.headline, s.items, s.itemIcons, s.answer, s.stat?.value]));
  });
});

describe("no-AI storyboard and the new scene types", () => {
  const make = (s: string) => {
    const t = timeFromScript(s);
    return offlineStoryboard(t.words, t.duration, "panels");
  };
  it("turns a myth and its fact into one scene", () => {
    const s = make("Here is something people often get wrong. Myth: goldfish forget everything in seconds. Fact: they remember for months. Follow for more.");
    const m = s.find((x) => x.layout === "myth-fact");
    expect(m?.comparison).toMatchObject({ leftTitle: "Goldfish forget everything in seconds", rightTitle: "They remember for months" });
  });
  it("puts dated sentences on a timeline", () => {
    const s = make("Phones changed a lot over the years. In 1876, Bell received his patent. In 1973, the first mobile call was made. Follow for more.");
    expect(s.find((x) => x.layout === "timeline")?.items).toEqual(["1876: Bell received his patent", "1973: The first mobile call was made"]);
    const b = make("ফোন অনেক বদলে গেছে এই কয় বছরে। ১৮৭৬ সালে বেল টেলিফোনের পেটেন্ট পান। ১৯৭৩ সালে প্রথম মোবাইল কল করা হয়। আরও জানতে ফলো করুন।");
    expect(b.find((x) => x.layout === "timeline")?.items.length).toBe(2);
  });
  it("offers the choices of a poll without claiming an answer", () => {
    const q = make("Let us settle this today. Which drink is best: tea, coffee or water? Follow for more.").find((x) => x.layout === "quiz");
    expect(q?.items).toEqual(["Tea", "Coffee", "Water"]);
    expect(q?.answer).toBe(-1);
  });
  it("uses the theme's own transition for about half the cuts", () => {
    const s = make("One thing is true. Two things are false. Is that right? Maybe it is so. We can test it today. Then we will know. Follow for more.");
    expect(s.filter((x) => x.transition === "panels").length).toBeGreaterThanOrEqual(Math.floor(s.length / 2));
  });
});
