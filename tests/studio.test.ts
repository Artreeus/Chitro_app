import { describe, expect, it } from "vitest";
import { offlineStoryboard } from "@/lib/ai/offline";
import { timeFromScript, tokenizeScript } from "@/lib/audio/align";
import { opening } from "@/lib/demos";
import { renderFrame } from "@/lib/renderer/renderFrame";
import type { Region } from "@/lib/renderer/env";
import { IDEAS } from "@/lib/sayings";
import { SceneSchema, blankProject, type Scene } from "@/lib/schema";
import { MIN_SCENE, addScene } from "@/lib/studio/store";
import { getTheme } from "@/lib/themes/registry";
import { fakeContext, installCanvas } from "./fakeCanvas";

installCanvas();
const scene = (id: string, start: number, end: number, x: Partial<Scene> = {}) => SceneSchema.parse({ id, start, end, layout: "hero-title", headline: id, ...x });

describe("adding a scene", () => {
  const list = [scene("a", 0, 4), scene("b", 4, 5), scene("c", 5, 9, { layout: "choice", items: ["x", "y"], goto: ["a", "b"], next: "a" })];
  it("shares the time of the chosen scene, without a gap", () => {
    const r = addScene(list, "a", "New")!;
    expect(r.scenes.map((s) => [s.start, s.end])).toEqual([[0, 2], [2, 4], [4, 5], [5, 9]]);
    expect(r.scenes[1]).toMatchObject({ id: r.id, layout: "hero-title", headline: "New" });
    expect(r.scenes[0].headline).toBe("a");
  });
  it("leaves the answers of a choice where they are, and leads on from the new scene", () => {
    const r = addScene(list, "c", "New")!;
    expect(r.scenes[2].goto).toEqual(["a", "b"]);
    expect(r.scenes[2].next).toBe("");
    expect(r.scenes[3].next).toBe("a");
  });
  it("says no when there is not enough time to share", () => {
    expect(addScene([scene("a", 0, MIN_SCENE * 1.5)], "a", "New")).toBeNull();
    expect(addScene(list, "nobody", "New")).toBeNull();
  });
});

describe("ready-made little scripts", () => {
  it.each([...IDEAS.en, ...IDEAS.bn])("$name becomes a whole video", ({ text }) => {
    const { words, duration } = timeFromScript(text);
    const scenes = offlineStoryboard(words, duration, "fade");
    expect(scenes.length).toBeGreaterThan(2);
    expect(scenes.at(-1)!.end).toBeCloseTo(duration, 1);
    expect(opening(text).length).toBeGreaterThan(3);
  });
  it("offers the same number in both languages", () => expect(IDEAS.en).toHaveLength(IDEAS.bn.length));
});

describe("the first sentence of a script", () => {
  it("stops at its own full stop", () => expect(opening("Tea first. Then the world.")).toBe("Tea first."));
  it("knows the Bangla full stop", () => expect(opening("আগে চা। তারপর দুনিয়া।")).toBe("আগে চা।"));
  it("is empty when nothing is written", () => expect(opening("  ")).toBe(""));
});

describe("words in the picture that can be clicked", () => {
  const text = "Tea first. Then the world.";
  const { words, duration } = timeFromScript(text);
  const p = blankProject({ script: text, words, duration, scenes: [scene("a", 0, duration, { headline: "Hello" })] });
  const look = (options: Partial<typeof p.options>) => {
    const regions: Region[] = [];
    renderFrame(fakeContext(1080, 1920), { ...p, options: { ...p.options, ...options } }, getTheme(p.themeId), words[1].start + 0.05, { regions });
    return regions;
  };
  it("include the captions and the channel name", () => {
    const all = look({ captions: true, handle: "@tea" });
    expect(all.find((r) => r.of === "captions")?.raw.split(" ").every((w) => tokenizeScript(text).includes(w))).toBe(true);
    expect(all.find((r) => r.of === "handle")?.raw).toBe("@tea");
    expect(all.some((r) => !r.of && r.raw === "Hello")).toBe(true);
    for (const r of all) expect(r.x >= 0 && r.x + r.w <= 1080 && r.y >= 0 && r.y + r.h <= 1920, r.raw).toBe(true);
  });
  it("leave them out when they are not shown", () => expect(look({ captions: false, handle: "" }).every((r) => !r.of)).toBe(true));
});
