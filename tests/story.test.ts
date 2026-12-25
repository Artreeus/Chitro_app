import { describe, expect, it } from "vitest";
import { scenesFromJson } from "@/lib/ai/scenes";
import { byChance, safeUrl, withScore } from "@/lib/play/state";
import { Story } from "@/lib/play/story";
import { blankProject, blankScene, type Scene } from "@/lib/schema";
import { scenesToJson } from "@/lib/studio/json";
import { swapScenes } from "@/lib/studio/store";

const scene = (id: string, i: number, patch: Partial<Scene> = {}) => blankScene({ id, start: i * 4, end: i * 4 + 4, headline: id, ...patch });
const film = (scenes: Scene[]) => blankProject({ id: "p", scenes, duration: scenes.length * 4 });
/** Lets real time pass in the small steps a screen would take. */
const run = (s: Story, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) s.advance(1 / 30);
};
const quiz = (id: string, i: number) => scene(id, i, { layout: "quiz", items: ["a", "b", "c"], answer: 1 });

describe("playing a video", () => {
  it("plays a plain video from start to end without stopping", () => {
    const s = new Story(film([scene("a", 0), scene("b", 1)]));
    run(s, 7.5);
    expect([s.phase, s.scene.id]).toEqual(["playing", "b"]);
    run(s, 1);
    expect(s.phase).toBe("done");
  });
  it("waits at a quiz for as long as it takes, then marks the answer and moves on", () => {
    const s = new Story(film([quiz("q", 0), scene("end", 1)]));
    run(s, 30);
    expect([s.phase, s.asks, s.scene.id]).toEqual(["waiting", "answer", "q"]);
    expect(s.time).toBeLessThan(4);
    expect(s.act({ kind: "pick", index: 1 })).toEqual({ kind: "right" });
    expect(s.act({ kind: "pick", index: 0 })).toBeNull();
    run(s, 1);
    expect(s.scene.id).toBe("q");
    run(s, 3);
    expect([s.scene.id, s.play.right, s.play.asked]).toEqual(["end", 1, 1]);
  });
  it("counts a wrong answer as asked, and lets the viewer go back and try again", () => {
    const s = new Story(film([scene("hi", 0), quiz("q", 1), scene("end", 2)]));
    run(s, 9);
    expect(s.act({ kind: "pick", index: 2 })).toEqual({ kind: "wrong" });
    run(s, 4);
    expect([s.scene.id, s.play.right, s.play.asked]).toEqual(["end", 0, 1]);
    s.back();
    s.back();
    expect([s.scene.id, s.play.asked]).toEqual(["q", 0]);
    run(s, 9);
    s.act({ kind: "pick", index: 1 });
    expect([s.play.right, s.play.asked]).toEqual([1, 1]);
  });
  it("follows the chosen path and joins the main story again", () => {
    const s = new Story(film([scene("fork", 0, { layout: "choice", items: ["left", "right"], goto: ["l", "r"] }), scene("l", 1, { next: "end-scene" }), scene("r", 2), scene("end-scene", 3)]));
    run(s, 6);
    s.act({ kind: "pick", index: 0 });
    run(s, 1.2);
    expect(s.scene.id).toBe("l");
    run(s, 4);
    expect([s.scene.id, s.play.from]).toEqual(["end-scene", "l"]);
    s.restart();
    run(s, 6);
    const jumps = s.jumps;
    s.act({ kind: "pick", index: 1 });
    run(s, 1.2);
    expect([s.scene.id, s.play.from, s.jumps]).toEqual(["r", "fork", jumps + 1]);
  });
  it("can end early, and never gets stuck in a link that leads nowhere", () => {
    const s = new Story(film([scene("a", 0, { next: "end" }), scene("b", 1)]));
    run(s, 5);
    expect([s.phase, s.scene.id]).toEqual(["done", "a"]);
    const lost = new Story(film([scene("a", 0, { next: "gone" }), scene("b", 1)]));
    run(lost, 5);
    expect(lost.scene.id).toBe("b");
  });
  it("turns cards both ways and goes on once every card was seen", () => {
    const s = new Story(film([scene("c", 0, { layout: "flip-cards", items: ["x", "y"], details: ["1", "2"] }), scene("end", 1)]));
    run(s, 10);
    expect(s.asks).toBe("flip");
    s.act({ kind: "flip", index: 0 });
    run(s, 5);
    expect(s.scene.id).toBe("c");
    s.act({ kind: "flip", index: 0 });
    expect(s.play.flips.c[0]).toBeLessThan(0);
    s.act({ kind: "flip", index: 1 });
    run(s, 4);
    expect(s.scene.id).toBe("end");
  });
  it("lets the viewer skip any question", () => {
    const s = new Story(film([quiz("q", 0), scene("b", 1, { layout: "before-after" }), scene("end", 2)]));
    run(s, 6);
    s.next();
    expect(s.scene.id).toBe("b");
    run(s, 10);
    expect(s.asks).toBe("slide");
    s.next();
    expect([s.scene.id, s.play.asked]).toEqual(["end", 0]);
  });
  it("spins a wheel once, by chance but always the same for the same moment, and names the prize", () => {
    const p = film([scene("w", 0, { layout: "wheel", items: ["pen", "book", "cake"], answer: 2 }), scene("end", 1, { headline: "You won {prize}" })]);
    const s = new Story(p);
    run(s, 9);
    expect(s.asks).toBe("spin");
    expect(withScore(p.scenes[1], p, s.play).headline).toBe("You won a surprise");
    expect(s.act({ kind: "spin", index: 0 })).toEqual({ kind: "spin" });
    expect(s.act({ kind: "spin", index: 0 })).toBeNull();
    const { index } = s.play.picks.w;
    expect(index).toBe(byChance(p.scenes[0], s.play.clock));
    run(s, 4);
    expect(s.scene.id).toBe("w");
    run(s, 3);
    expect(s.scene.id).toBe("end");
    expect(withScore(p.scenes[1], p, s.play).headline).toBe(`You won ${["pen", "book", "cake"][index]}`);
    // A plain video names the one that is ticked.
    expect(withScore(p.scenes[1], p).headline).toBe("You won cake");
    const all = new Set(Array.from({ length: 200 }, (_, i) => byChance(p.scenes[0], i * 0.173)));
    expect([...all].sort()).toEqual([0, 1, 2]);
  });
  it("turns a ring of cards by tap and by drag, and waits until the viewer goes on", () => {
    const s = new Story(film([scene("r", 0, { layout: "carousel", items: ["a", "b", "c"] }), scene("end", 1)]));
    run(s, 9);
    expect(s.asks).toBe("turn");
    const from = Math.round(s.facing);
    s.act({ kind: "turn", index: 1 });
    run(s, 1);
    expect(s.facing).toBeCloseTo(from + 1, 2);
    s.act({ kind: "turn", index: -1 });
    s.act({ kind: "turn", index: -1 });
    run(s, 1);
    expect(s.facing).toBeCloseTo(from - 1, 2);
    s.turnTo(from + 0.4, false);
    expect(s.facing).toBeCloseTo(from + 0.4, 5);
    run(s, 20);
    expect([s.phase, s.scene.id]).toEqual(["waiting", "r"]);
    s.next();
    s.back();
    expect([s.scene.id, Object.keys(s.play.turns)]).toEqual(["r", []]);
  });
  it("starts a new round when a path leads back", () => {
    const s = new Story(film([scene("hi", 0), scene("w", 1, { layout: "wheel", items: ["a", "b", "c"] }), quiz("q", 2), scene("again", 3, { layout: "choice", items: ["yes", "no"], goto: ["w", "end"] }), scene("bye", 4)]));
    for (const round of [1, 2]) {
      run(s, 10);
      expect([s.scene.id, s.asks], `round ${round}`).toEqual(["w", "spin"]);
      s.act({ kind: "spin", index: 0 });
      run(s, 12);
      s.act({ kind: "pick", index: 1 });
      run(s, 8);
      expect([s.scene.id, s.asks, s.play.right, s.play.asked]).toEqual(["again", "choose", 1, 1]);
      s.act({ kind: "pick", index: round === 1 ? 0 : 1 });
      run(s, 1.2);
    }
    expect([s.phase, s.scene.id]).toEqual(["done", "again"]);
  });
  it("opens one gift box and no second one", () => {
    const s = new Story(film([scene("g", 0, { layout: "gift-box", items: ["a", "b"] }), scene("end", 1)]));
    run(s, 9);
    expect(s.asks).toBe("open");
    expect(s.act({ kind: "pick", index: 1 })).toEqual({ kind: "open" });
    expect(s.act({ kind: "pick", index: 0 })).toBeNull();
    run(s, 4);
    expect(s.scene.id).toBe("end");
  });
  it("opens only real web, mail and phone links", () => {
    expect(["example.com", "https://a.b/c", "mailto:a@b.c", "tel:+880"].map(safeUrl)).toEqual(["https://example.com/", "https://a.b/c", "mailto:a@b.c", "tel:+880"]);
    expect(["javascript:alert(1)", "data:text/html,x", "file:///c:/x", "", "just words", "JaVaScRiPt:x"].map(safeUrl)).toEqual(["", "", "", "", "", ""]);
  });
  it("puts the score into the text, full marks when nobody is playing", () => {
    const p = film([quiz("q", 0), quiz("r", 1), scene("end", 2, { headline: "You got {score} of {total}" })]);
    const s = new Story(p);
    s.play.right = 1;
    expect(withScore(p.scenes[2], p, s.play).headline).toBe("You got 1 of 2");
    expect(withScore(p.scenes[2], p).headline).toBe("You got 2 of 2");
    expect(withScore(p.scenes[2], { ...p, language: "bn" }).headline).toBe("You got ২ of ২");
  });
  it("keeps links between scenes through JSON and when two scenes trade places", () => {
    const p = film([scene("a", 0, { layout: "choice", items: ["x", "y"], goto: ["b", "c"] }), scene("b", 1, { next: "end" }), scene("c", 2, { url: "example.com", layout: "cta" })]);
    const back = scenesFromJson(JSON.parse(scenesToJson(p.scenes)), { duration: p.duration, words: [] }).scenes;
    expect(back[0].goto).toEqual([back[1].id, back[2].id]);
    expect([back[1].next, back[2].url]).toEqual(["end", "example.com"]);
    const t = swapScenes(p.scenes, 1, 2);
    expect(t[0].goto).toEqual(["c", "b"]);
    expect(t[1].layout).toBe("cta");
  });
});
