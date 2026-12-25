import { describe, expect, it } from "vitest";
import { extractJson, scenesFromJson } from "@/lib/ai/scenes";
import { timeFromScript } from "@/lib/audio/align";

const { words, duration } = timeFromScript("Sleep matters more than you think. Adults need seven hours or more. Turn the lights down early. Follow for more.");
const good = { scenes: [{ start: 0, end: 3, layout: "question-hook", headline: "Tired?" }, { start: 3, end: 99, layout: "cta", headline: "Follow" }] };

describe("reading storyboard JSON", () => {
  it.each([
    ["plain", JSON.stringify(good)],
    ["fenced", "Sure! Here it is:\n```json\n" + JSON.stringify(good, null, 2) + "\n```\nEnjoy!"],
    ["trailing commas", '{"scenes":[{"start":0,"end":3,"layout":"question-hook","headline":"Tired?",},{"start":3,"end":9,"layout":"cta","headline":"Follow",},],}'],
    ["curly quotes", "{\u201cscenes\u201d:[{\u201cstart\u201d:0,\u201cend\u201d:3,\u201clayout\u201d:\u201cquestion-hook\u201d,\u201cheadline\u201d:\u201cTired?\u201d},{\u201cstart\u201d:3,\u201cend\u201d:9,\u201clayout\u201d:\u201ccta\u201d,\u201cheadline\u201d:\u201cFollow\u201d}]}"],
    ["cut off", '{"scenes":[{"start":0,"end":3,"layout":"question-hook","headline":"Tired?"},{"start":3,"end":9,"layout":"cta","headline":"Follow"},{"start":9,"end":12,"layo'],
  ])("accepts %s", (_n, reply) => {
    const { scenes } = scenesFromJson(extractJson(reply), { duration, words });
    expect(scenes.map((s) => s.layout)).toEqual(["question-hook", "cta"]);
    expect(scenes[0].start).toBe(0);
    expect(scenes.at(-1)!.end).toBeCloseTo(duration, 2);
    scenes.slice(1).forEach((s, i) => expect(s.start).toBe(scenes[i].end));
  });

  it("keeps quotes inside strings", () => {
    const v = extractJson('```json\n{"scenes":[{"headline":"He said \\"go\\", then left",}]}\n```') as { scenes: { headline: string }[] };
    expect(v.scenes[0].headline).toBe('He said "go", then left');
  });

  it("falls back when a layout has no data, and reads loose field names", () => {
    const { scenes } = scenesFromJson([
      { startTime: "0:00", layout: "Bar Chart", title: "No data" },
      { startTime: "0:04", layout: "compare", title: "A vs B", comparison: { left: { title: "A", items: ["x"] }, right: { title: "B", items: ["y"] } } },
      { startTime: "৮", layout: "number", stat: { number: "৭০%" }, title: "ভাগ" },
    ], { duration: 14, words: [] });
    expect(scenes.map((s) => s.layout)).toEqual(["hero-title", "comparison", "big-stat"]);
    expect(scenes[1].comparison?.rightItems).toEqual(["y"]);
  });

  it("rejects replies with nothing usable", () => {
    expect(() => extractJson("I cannot help with that.")).toThrow();
    expect(() => scenesFromJson({ scenes: [] }, { duration, words })).toThrow();
  });
  it("drops markup that models sneak into text", () => {
    const { scenes } = scenesFromJson({ scenes: [{ start: 0, end: 5, layout: "hero-title", headline: "Drink **more** <b>water</b>?" }] }, { duration: 5, words: [] });
    expect(scenes[0].headline).toBe("Drink more water?");
  });
});
