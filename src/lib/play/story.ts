import type { Scene, VideoProject } from "../schema";
import { byChance, choicesOf, cardsOf, facing, holdTime, isInteractive, newPlay, safeUrl, wedgesOf, type Hit, type Play } from "./state";

export type Phase = "playing" | "waiting" | "done";
export interface Feedback {
  kind: "right" | "wrong" | "pick" | "flip" | "slide" | "link" | "spin" | "open" | "turn";
  url?: string;
}

type Asks = "answer" | "choose" | "flip" | "slide" | "spin" | "open" | "turn";
const ASKS: Partial<Record<Scene["layout"], Asks>> = { quiz: "answer", choice: "choose", "flip-cards": "flip", "before-after": "slide", wheel: "spin", "gift-box": "open", carousel: "turn", cube: "turn" };

/** How long a choice stays on screen before the story moves on. */
const LINGER: Partial<Record<Scene["layout"], number>> = { quiz: 1.9, choice: 0.85, "flip-cards": 2.6, wheel: 5.7, "gift-box": 3.6 };

/**
 * One viewing of a video: what time it is, what has been chosen, and which scene comes next.
 * It knows nothing about screens or sound, so the app, an exported page and the tests share it.
 */
export class Story {
  time = 0;
  phase: Phase = "playing";
  play: Play = newPlay();
  /** Goes up whenever time moved by anything other than playing on, so sound can follow. */
  jumps = 0;
  private skipped = new Set<string>();
  private trail: string[] = [];

  constructor(readonly project: VideoProject) {}

  get scene(): Scene {
    const { scenes } = this.project;
    for (let i = scenes.length - 1; i >= 0; i--) if (this.time >= scenes[i].start) return scenes[i];
    return scenes[0];
  }
  private byId = (id: string) => this.project.scenes.find((s) => s.id === id);

  /** Seconds since the viewer answered this scene, or null. */
  private answered(s: Scene): number | null {
    const { picks, flips, clock } = this.play;
    if (this.skipped.has(s.id)) return Infinity;
    if (["quiz", "choice", "wheel", "gift-box"].includes(s.layout)) return picks[s.id] ? clock - picks[s.id].at : null;
    if (s.layout === "flip-cards") {
      const turned = Object.values(flips[s.id] ?? {});
      return turned.length >= cardsOf(s).length ? clock - Math.max(...turned.map(Math.abs)) : null;
    }
    return null;
  }

  /** Moves on by `dt` seconds of real time. `heard` is where the voice is, when it is playing. */
  advance(dt: number, heard?: number): void {
    this.play.clock += dt;
    if (this.phase === "done") return;
    const s = this.scene;
    const hold = holdTime(s, this.project.words);
    const since = this.answered(s);
    const next = heard !== undefined && Math.abs(heard - this.time) < 0.6 ? Math.max(this.time, heard) : this.time + dt;
    if (hold !== null) {
      const stop = s.start + hold;
      const free = since !== null && since >= (LINGER[s.layout] ?? 0);
      if (since === null && next >= stop) {
        this.time = Math.max(this.time, Math.min(stop, next));
        this.phase = "waiting";
        return;
      }
      // Answered, but the result still needs a moment before the picture may change.
      if (!free && next >= s.end - 0.05) {
        this.time = Math.max(this.time, s.end - 0.05);
        this.phase = "waiting";
        return;
      }
      if (free && s.layout === "choice") return this.leave(s);
    }
    this.phase = "playing";
    if (next >= s.end) this.leave(s, next);
    else this.time = next;
  }

  /** Where the story goes after a scene. */
  private after(s: Scene): Scene | "end" | null {
    const pick = this.play.picks[s.id];
    const target = (s.layout === "choice" && pick ? s.goto[pick.index] : "") || s.next;
    if (target === "end") return "end";
    const jump = target ? this.byId(target) : undefined;
    if (jump) return jump;
    return this.project.scenes[this.project.scenes.indexOf(s) + 1] ?? null;
  }
  private leave(s: Scene, at?: number): void {
    const to = this.after(s);
    if (to === "end" || !to) {
      this.time = to === "end" ? Math.max(this.time, s.end - 0.02) : this.project.duration;
      this.phase = "done";
      return;
    }
    this.trail.push(s.id);
    this.phase = "playing";
    // A way back to an earlier scene starts a new round: everything from there on can be answered again.
    if (to.start < s.end) for (const x of this.project.scenes) if (x.start >= to.start && x.start <= s.start) this.forget(x);
    const flows = to.start === s.end;
    this.play.from = flows ? null : s.id;
    if (flows && at !== undefined) this.time = at;
    else this.jump(to.start);
  }
  private jump(t: number): void {
    this.time = Math.max(0, Math.min(this.project.duration, t));
    this.jumps++;
  }

  /** The topmost place under a point, in full-size pixels. */
  at(x: number, y: number): Hit | null {
    return this.play.hits.findLast((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) ?? null;
  }

  act(hit: Pick<Hit, "kind" | "index"> & Partial<Hit>, x?: number): Feedback | null {
    const s = this.scene;
    const { play } = this;
    if (hit.kind === "link") return { kind: "link", url: safeUrl(s.url) };
    if (hit.kind === "spin") {
      if (play.picks[s.id] || wedgesOf(s).length < 2) return null;
      play.picks[s.id] = { index: byChance(s, play.clock), at: play.clock };
      return { kind: "spin" };
    }
    if (hit.kind === "turn") {
      // From wherever it is now, on to the next whole card.
      this.turnTo(Math.round(play.turns[s.id]?.to ?? this.facing) + (hit.index < 0 ? -1 : 1), true);
      return { kind: "turn" };
    }
    if (hit.kind === "pick") {
      if (play.picks[s.id] || hit.index >= choicesOf(s).length) return null;
      play.picks[s.id] = { index: hit.index, at: play.clock };
      if (s.layout === "gift-box") return { kind: "open" };
      if (s.layout !== "quiz" || s.answer < 0) return { kind: "pick" };
      play.asked++;
      const ok = hit.index === s.answer;
      if (ok) play.right++;
      return { kind: ok ? "right" : "wrong" };
    }
    if (hit.kind === "flip") {
      const cards = (play.flips[s.id] ??= {});
      const now = Math.max(0.001, play.clock);
      cards[hit.index] = (cards[hit.index] ?? 0) > 0 ? -now : now;
      return { kind: "flip" };
    }
    if (x !== undefined && hit.w) play.slides[s.id] = Math.max(0, Math.min(1, (x - hit.x!) / hit.w));
    return { kind: "slide" };
  }

  /** Which card of the ring faces the viewer now. */
  get facing(): number {
    return facing(this.scene, this.project.words, this.time - this.scene.start, this.play);
  }
  /** Turns the ring. `glide` lets it run to its place, otherwise it stays under the finger. */
  turnTo(pos: number, glide: boolean): void {
    this.play.turns[this.scene.id] = { from: glide ? this.facing : pos, to: pos, at: this.play.clock };
  }

  /** Moves on without answering, or to the next scene. */
  next(): void {
    const s = this.scene;
    if (this.phase === "done") return;
    this.skipped.add(s.id);
    this.leave(s);
  }
  back(): void {
    const s = this.scene;
    // Like a music player: first to the start of this scene, then to the one before.
    const early = this.time - s.start < 1.2;
    const to = early ? this.byId(this.trail.pop() ?? "") ?? this.project.scenes[this.project.scenes.indexOf(s) - 1] ?? s : s;
    this.forget(s);
    this.forget(to);
    this.play.from = null;
    this.phase = "playing";
    this.jump(to.start);
  }
  /** Going back lets the viewer answer again. */
  private forget(s: Scene): void {
    const pick = this.play.picks[s.id];
    if (pick && s.layout === "quiz" && s.answer >= 0) {
      this.play.asked--;
      if (pick.index === s.answer) this.play.right--;
    }
    delete this.play.picks[s.id];
    delete this.play.flips[s.id];
    delete this.play.slides[s.id];
    delete this.play.turns[s.id];
    this.skipped.delete(s.id);
  }
  restart(): void {
    this.play = newPlay();
    this.skipped.clear();
    this.trail = [];
    this.phase = "playing";
    this.jump(0);
  }
  /** What the scene on screen wants from the viewer right now. */
  get asks(): Asks | null {
    const s = this.scene;
    if (this.phase === "done" || !isInteractive(s) || this.answered(s) !== null) return null;
    if (this.phase !== "waiting") return null;
    return ASKS[s.layout] ?? null;
  }
}
