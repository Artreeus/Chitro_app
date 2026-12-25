import { describe, expect, it } from "vitest";
import { answerTime, spokenTimes, trail } from "@/lib/renderer/cues";
import { SceneSchema, type Word } from "@/lib/schema";
import { demoProjects } from "@/lib/demos";
import { getTemplate, templatePreview } from "@/lib/templates";

const say = (text: string, each = 0.4): Word[] => text.split(" ").map((t, i) => ({ text: t, start: i * each, end: i * each + 0.3 }));
const scene = (end: number, start = 0) => SceneSchema.parse({ id: "a", start, end, layout: "steps", headline: "x" });

describe("items arrive as they are spoken", () => {
  it("follows shortened items through the narration", () => {
    const w = say("Here is a simple plan. First, drink one glass when you wake up. Second, keep a bottle on your desk. Third, drink before every meal.");
    const t = spokenTimes(scene(12), w, ["One glass when you wake", "A bottle on your desk", "Before every meal"])!;
    const at = (word: string, from = 0) => w.findIndex((x, i) => i >= from && x.text.startsWith(word)) * 0.4;
    expect(t[0]).toBeCloseTo(at("drink") - 0.12, 2);
    expect(t[1]).toBeCloseTo(at("keep") - 0.12, 2);
    expect(t[2]).toBeCloseTo(at("drink", 10) - 0.12, 2);
  });
  it("matches Bangla word endings", () => {
    const w = say("প্রথমে, এক গ্লাস পানি খান। এরপর, দশ মিনিট হাঁটুন।");
    const t = spokenTimes(scene(6), w, ["এক গ্লাস পানি", "দশ মিনিট হাঁটা"])!;
    expect(t[0]).toBeLessThan(t[1]);
    expect(t[1]).toBeCloseTo(6 * 0.4 - 0.12, 2);
  });
  it("steps aside when the voice says something else", () => {
    expect(spokenTimes(scene(6), say("nothing here is on the list at all"), ["Red", "Green", "Blue"])).toBeNull();
    expect(spokenTimes(scene(6), [], ["Red"])).toBeNull();
  });
  it("finds the answer of a quiz after the choices, not among them", () => {
    const w = say("Which one is biggest? Mars, Saturn or Jupiter? The answer is Jupiter.");
    expect(answerTime(scene(6), w, "Jupiter", 3.2)).toBeCloseTo(11 * 0.4, 2);
    expect(answerTime(scene(6), w, "Mars", 3.2)).toBeNull();
  });
  it.each(["en", "bn"] as const)("every quiz in the template says its answer after the choices (%s)", (lang) => {
    const p = templatePreview(getTemplate("quiz-time")!, lang);
    const quizzes = p.scenes.filter((s) => s.layout === "quiz");
    expect(quizzes).toHaveLength(3);
    for (const s of quizzes) {
      const last = Math.max(...spokenTimes(s, p.words, s.items)!);
      expect(answerTime(s, p.words, s.items[s.answer], last + 0.75)).toBeGreaterThan(last + 1);
    }
  });
  it("always leaves time to read the last item, in order", () => {
    for (const p of demoProjects())
      for (const s of p.scenes) {
        const t = spokenTimes(s, p.words, s.items);
        if (!t) continue;
        t.forEach((x, i) => expect(x).toBeGreaterThan(i ? t[i - 1] : 0));
        expect(t.at(-1)!).toBeLessThan(s.end - s.start - 0.3);
      }
  });
  it("moves the line to each item on time", () => {
    expect([0, 1, 3, 5, 9].map((x) => trail([1, 3, 5], x))).toEqual([0, 0, 0.5, 1, 1]);
  });
});
