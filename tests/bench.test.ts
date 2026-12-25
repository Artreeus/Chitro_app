import { describe, expect, it } from "vitest";
import { SceneSchema, blankProject } from "@/lib/schema";
import { fieldOf, sceneClip } from "@/lib/studio/bench";

const scene = (x: object) => SceneSchema.parse({ id: "s", start: 2, end: 6, layout: "bullet-list", headline: "Three good reasons", items: ["Save time", "Save money"], ...x });

describe("finding the field behind drawn words", () => {
  it("matches text that a theme has put in capitals", () => expect(fieldOf(scene({}), "THREE GOOD REASONS")).toBe("headline"));
  it("finds list items by position", () => expect(fieldOf(scene({}), "Save money")).toBe("item.1"));
  it("matches one line of a longer text", () => expect(fieldOf(scene({ subtitle: "1971: The war ends" }), "The war ends")).toBe("subtitle"));
  it("sends a counting number to the number field", () => expect(fieldOf(scene({ layout: "big-stat", stat: { value: "১,২০০", label: "মানুষ" } }), "৩৪৭")).toBe("stat"));
  it("reads Bangla with its vowel signs", () => expect(fieldOf(scene({ items: ["পানি", "পান"] }), "পান")).toBe("item.1"));
  it("knows nothing about words that are not in the scene", () => expect(fieldOf(scene({}), "@channel")).toBeNull());
});

describe("one scene as a clip", () => {
  const p = blankProject({ duration: 6, scenes: [scene({ id: "a", start: 0, end: 2 }), scene({ id: "b" })] });
  it("starts at zero and keeps its place among the scenes", () => {
    const c = sceneClip(p, 1);
    expect(c.scenes).toHaveLength(2);
    expect(c.scenes[1]).toMatchObject({ id: "b", start: 0, end: 4 });
    expect(c.duration).toBe(4);
  });
  it("is the same object until something changes", () => {
    expect(sceneClip(p, 1)).toBe(sceneClip({ ...p, name: "New name" }, 1));
    expect(sceneClip(p, 1)).not.toBe(sceneClip({ ...p, themeId: "neo-brutalist" }, 1));
  });
});
