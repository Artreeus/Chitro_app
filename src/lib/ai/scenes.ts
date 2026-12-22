import { toBnDigits } from "../format";
import { LAYOUTS, SceneSchema, TRANSITIONS, uid, type LayoutKind, type Scene, type TransitionKind, type Word } from "../schema";

/* ---------------------------------------------------------- reading JSON */

/** Pulls the JSON out of a model's reply: markdown fences, chatter, trailing commas and a cut-off end are all handled. */
export function extractJson(reply: string): unknown {
  const text = reply.replace(/^\uFEFF/, "").trim();
  const fenced = /```(?:json|JSON)?\s*([\s\S]*?)(?:```|$)/.exec(text)?.[1];
  for (const candidate of [text, fenced, sliceJson(fenced ?? text)]) {
    if (!candidate) continue;
    for (const attempt of [candidate, repair(candidate)]) {
      try {
        const v: unknown = JSON.parse(attempt);
        if (v && typeof v === "object") return v;
      } catch {
        /* try the next form */
      }
    }
  }
  throw new Error("No valid JSON was found in this reply.");
}

function sliceJson(s: string): string {
  const i = s.search(/[[{]/);
  if (i < 0) return "";
  const end = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  return s.slice(i, end > i ? end + 1 : undefined);
}

function repair(src: string): string {
  // Walk the text once, tracking strings and brackets, so quotes inside strings are left alone.
  let out = "";
  let inStr = false;
  const open: string[] = [];
  let lastComplete = -1;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inStr) {
      if (c === "\\") {
        out += c + (src[++i] ?? "");
        continue;
      }
      if (c === "\n") {
        out += "\\n";
        continue;
      }
      if (c === '"') inStr = false;
      out += c;
      continue;
    }
    if (c === '"' || c === "\u201c" || c === "\u201d") {
      inStr = true;
      out += '"';
      if (c !== '"') {
        const close = src.slice(i + 1).search(/[\u201c\u201d]/);
        if (close >= 0) {
          out += src.slice(i + 1, i + 1 + close).replace(/"/g, '\\"') + '"';
          i += close + 1;
          inStr = false;
        }
      }
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (c === "{" || c === "[") open.push(c === "{" ? "}" : "]");
    if (c === "}" || c === "]") {
      out = out.replace(/,\s*$/, "");
      open.pop();
      out += c;
      if (c === "}") lastComplete = out.length;
      continue;
    }
    out += c;
  }
  if (!open.length && !inStr) return out;
  // The reply was cut off. Keep every scene that finished and close the brackets.
  if (lastComplete > 0) {
    const kept = out.slice(0, lastComplete);
    const stack: string[] = [];
    let str = false;
    for (let i = 0; i < kept.length; i++) {
      const c = kept[i];
      if (c === "\\" && str) i++;
      else if (c === '"') str = !str;
      else if (!str && (c === "{" || c === "[")) stack.push(c === "{" ? "}" : "]");
      else if (!str && (c === "}" || c === "]")) stack.pop();
    }
    return kept + stack.reverse().join("");
  }
  return out;
}

/* ------------------------------------------------------------- coercion */

const LAYOUT_ALIAS: Record<string, LayoutKind> = {
  hero: "hero-title", title: "hero-title", stat: "big-stat", number: "big-stat", bigstat: "big-stat", list: "bullet-list", bullets: "bullet-list",
  bulletlist: "bullet-list", compare: "comparison", versus: "comparison", vs: "comparison", question: "question-hook", hook: "question-hook",
  calltoaction: "cta", chat: "chat-bubble", message: "chat-bubble", search: "search-bar", chart: "bar-chart", bars: "bar-chart", graph: "bar-chart",
  step: "steps", process: "steps", kinetic: "kinetic-text", words: "kinetic-text",
  features: "feature-grid", feature: "feature-grid", grid: "feature-grid", tiles: "feature-grid", bento: "feature-grid", ring: "progress-ring", percent: "progress-ring",
  donut: "progress-ring", progress: "progress-ring", line: "line-chart", linegraph: "line-chart", trend: "line-chart", history: "timeline", dates: "timeline",
  notification: "notifications", alerts: "notifications", post: "social-post", tweet: "social-post", social: "social-post", myth: "myth-fact", mythvsfact: "myth-fact",
  mythbuster: "myth-fact", poll: "quiz", trivia: "quiz", choices: "quiz",
  branch: "choice", decision: "choice", paths: "choice", flipcards: "flip-cards", flashcards: "flip-cards", cards: "flip-cards", beforeafter: "before-after",
  slider: "before-after", timer: "countdown", price: "price-card", pricing: "price-card", offer: "price-card", plan: "price-card",
  spinner: "wheel", luckywheel: "wheel", prizewheel: "wheel", roulette: "wheel", gift: "gift-box", gifts: "gift-box", giftboxes: "gift-box", surprise: "gift-box", mysterybox: "gift-box",
  slides: "carousel", gallery: "carousel", cardring: "carousel", threedcards: "carousel", box: "cube", threedcube: "cube",
};
const squash = (s: unknown) => String(s ?? "").toLowerCase().replace(/[^a-z]/g, "");
const layoutOf = (v: unknown): LayoutKind | null => LAYOUTS.find((l) => squash(l) === squash(v)) ?? LAYOUT_ALIAS[squash(v)] ?? null;
const transitionOf = (v: unknown): TransitionKind | null => TRANSITIONS.find((l) => squash(l) === squash(v)) ?? null;

const str = (v: unknown, max: number): string => {
  if (v === null || v === undefined || typeof v === "object") return "";
  const s = String(v).replace(/<\/?(?:b|i|u|em|strong|mark|span|br|p|small)\b[^<>]*>/gi, " ").replace(/\*\*|__|`/g, "").replace(/ +([?!.,;:।])/g, "$1").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).trim();
};
const num = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const clean = v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const mm = /^(\d+):(\d+(?:\.\d+)?)$/.exec(clean.trim());
  if (mm) return Number(mm[1]) * 60 + Number(mm[2]);
  const n = parseFloat(clean.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
};
const strings = (v: unknown, n: number, max: number): string[] =>
  Array.isArray(v) ? v.map((x) => str(x && typeof x === "object" ? ((x as Record<string, unknown>).text ?? (x as Record<string, unknown>).label ?? (x as Record<string, unknown>).title) : x, max)).filter(Boolean).slice(0, n) : [];

type Raw = Record<string, unknown>;

function sceneFrom(r: Raw): Omit<Scene, "start" | "end"> & { start: number | null; end: number | null } {
  const stat = (r.stat && typeof r.stat === "object" ? r.stat : null) as Raw | null;
  const statValue = str(stat?.value ?? stat?.number ?? (typeof r.stat === "string" || typeof r.stat === "number" ? r.stat : ""), 24);
  const c = (r.comparison && typeof r.comparison === "object" ? r.comparison : r.myth && r.fact ? r : null) as Raw | null;
  const items = strings(r.items ?? r.bullets ?? r.points ?? r.steps ?? r.list ?? r.options ?? r.choices ?? r.features ?? r.events, 6, 160);
  const messages = Array.isArray(r.messages)
    ? (r.messages as Raw[])
        .map((m, i) => ({
          from: (/me|right|you|reply|user/i.test(String(m?.from ?? "")) ? "me" : m?.from ? "them" : i % 2 ? "me" : "them") as "me" | "them",
          text: str(m?.text ?? m?.message ?? (typeof m === "string" ? m : ""), 220),
        }))
        .filter((m) => m.text)
        .slice(0, 5)
    : [];
  const bars = Array.isArray(r.bars)
    ? (r.bars as Raw[]).map((b) => ({ label: str(b?.label ?? b?.name, 60), value: num(b?.value) })).filter((b): b is { label: string; value: number } => b.value !== null && !!b.label).slice(0, 6)
    : [];
  const comparison = c && {
    leftTitle: str(c.leftTitle ?? c.left_title ?? c.myth ?? (typeof c.left === "string" ? c.left : (c.left as Raw)?.title), 80),
    leftItems: strings(c.leftItems ?? c.left_items ?? (c.left as Raw)?.items, 4, 140),
    rightTitle: str(c.rightTitle ?? c.right_title ?? c.fact ?? (typeof c.right === "string" ? c.right : (c.right as Raw)?.title), 80),
    rightItems: strings(c.rightItems ?? c.right_items ?? (c.right as Raw)?.items, 4, 140),
  };
  let layout = layoutOf(r.layout ?? r.type) ?? "hero-title";
  // A layout without its data would render half empty, so it falls back to one that fits.
  if (layout === "big-stat" && !statValue && !/[\d০-৯]/.test(str(r.headline, 220))) layout = "hero-title";
  if (layout === "progress-ring" && !statValue && !/[\d০-৯]/.test(str(r.headline, 220))) layout = "hero-title";
  if (layout === "line-chart" && bars.length < 3) layout = "bar-chart";
  if (layout === "bar-chart" && bars.length < 2) layout = statValue ? "big-stat" : "hero-title";
  if ((layout === "comparison" || layout === "myth-fact") && !(comparison?.leftTitle && comparison.rightTitle)) layout = "hero-title";
  if ((layout === "quiz" || layout === "choice") && items.length < 2) layout = "question-hook";
  if ((layout === "wheel" || layout === "carousel") && items.length < 2) layout = "hero-title";
  if (["flip-cards", "gift-box", "cube"].includes(layout) && !items.length) layout = "hero-title";
  if (layout === "before-after" && !(comparison?.leftTitle && comparison.rightTitle)) layout = "hero-title";
  if (layout === "countdown" && !/[\d০-৯]/.test(statValue)) layout = "hero-title";
  if (layout === "price-card" && !statValue) layout = items.length ? "bullet-list" : "hero-title";
  if (["bullet-list", "steps", "feature-grid", "timeline", "notifications"].includes(layout) && !items.length) layout = "hero-title";
  return {
    id: uid("sc"),
    start: num(r.start ?? r.startTime ?? r.start_time),
    end: num(r.end ?? r.endTime ?? r.end_time),
    layout,
    transition: transitionOf(r.transition) ?? "fade",
    headline: str(r.headline ?? r.title ?? r.text, 220),
    subtitle: str(r.subtitle ?? r.subheadline ?? r.caption, 320),
    highlight: str(r.highlight ?? r.keyword, 100),
    icon: str(r.icon, 60).toLowerCase().replace(/[\s_]+/g, "-") || "sparkles",
    stat: statValue ? { value: statValue, label: str(stat?.label, 120) } : undefined,
    items,
    itemIcons: strings(r.itemIcons ?? r.item_icons ?? r.icons, 6, 60).map((x) => x.toLowerCase().replace(/[\s_]+/g, "-")),
    answer: answerOf(r.answer ?? r.correct ?? r.correctAnswer, items),
    details: Array.isArray(r.details ?? r.backs) ? ((r.details ?? r.backs) as unknown[]).slice(0, 6).map((x) => str(x, 200)) : [],
    // Scene numbers for now. They become ids once every scene has one.
    goto: Array.isArray(r.goto) ? (r.goto as unknown[]).slice(0, 6).map(sceneRef) : [],
    next: sceneRef(r.next),
    url: str(r.url ?? r.link, 500),
    comparison: comparison?.leftTitle && comparison.rightTitle ? comparison : undefined,
    messages,
    bars,
    unit: str(r.unit, 12),
    attribution: str(r.attribution ?? r.author, 100),
    button: str(r.button ?? r.buttonText, 60),
    imageId: null,
    image2Id: null,
    imageMode: "background",
  };
}

/** "end", or a scene number counted from 1, written as "#3". */
function sceneRef(v: unknown): string {
  if (typeof v === "string" && /^end$/i.test(v.trim())) return "end";
  const n = num(v);
  return n !== null && Number.isInteger(n) && n > 0 && n < 100 ? `#${n}` : "";
}

/** The right answer may come as the option itself, as its letter, or as a number counted from 0. */
function answerOf(v: unknown, items: string[]): number {
  if (typeof v === "number") return Number.isInteger(v) && v >= 0 && v < items.length ? v : -1;
  const s = str(v, 160).toLowerCase();
  if (!s) return -1;
  const same = items.findIndex((x) => x.toLowerCase() === s || (s.length > 2 && (x.toLowerCase().includes(s) || s.includes(x.toLowerCase()))));
  if (same >= 0) return same;
  const letter = /^[a-d]$/.test(s) ? s.charCodeAt(0) - 97 : "কখগঘ".indexOf(s[0]);
  return s.length <= 2 && letter >= 0 && letter < items.length ? letter : -1;
}

/** Snaps scene cuts to word gaps, closes holes, and stretches the last scene to the end. */
export function fitTimeline(scenes: Scene[], duration: number, words: Word[], minLen = 0.8): Scene[] {
  if (!scenes.length || duration <= 0) return [];
  const list = [...scenes].sort((a, b) => a.start - b.start);
  const starts = words.map((w) => w.start);
  const snap = (t: number) => {
    let best = t;
    let d = 0.7;
    for (const s of starts) {
      const cut = Math.max(0, s - 0.08);
      if (Math.abs(cut - t) < d) {
        d = Math.abs(cut - t);
        best = cut;
      }
    }
    return best;
  };
  const cuts = [0];
  const kept = [list[0]];
  for (let i = 1; i < list.length; i++) {
    const at = snap(list[i].start);
    if (at - cuts[cuts.length - 1] < minLen || duration - at < minLen) continue;
    cuts.push(at);
    kept.push(list[i]);
  }
  return kept.map((s, i) => ({ ...s, start: round(cuts[i]), end: round(cuts[i + 1] ?? duration) }));
}
const round = (n: number) => Math.round(n * 1000) / 1000;

/** Something that was adjusted, in both languages. */
export interface Note {
  en: string;
  bn: string;
}
export interface SceneParse {
  scenes: Scene[];
  /** Things that were adjusted, shown to the user in step 3. */
  notes: Note[];
}

/** Turns any reasonable storyboard JSON into valid scenes, then checks each one with Zod. */
export function scenesFromJson(value: unknown, o: { duration: number; words: Word[]; window?: { start: number; end: number } }): SceneParse {
  const root = value as Raw | Raw[];
  const project = !Array.isArray(root) && root?.project && typeof root.project === "object" ? (root.project as Raw) : null;
  const list = Array.isArray(root) ? root : ((root?.scenes ?? project?.scenes ?? root?.storyboard ?? root?.data) as Raw[] | undefined);
  if (!Array.isArray(list) || !list.length) throw new Error('The JSON has no "scenes" list.');
  const notes: Note[] = [];
  const win = o.window ?? { start: 0, end: o.duration };
  const raws = list.filter((r): r is Raw => !!r && typeof r === "object").map(sceneFrom);
  const timed = raws.filter((r) => r.start !== null).length;
  if (timed < raws.length) notes.push({ en: "Some scenes had no start time, so they were spaced evenly.", bn: "কিছু দৃশ্যের শুরুর সময় ছিল না, তাই সমান ভাগে বসানো হয়েছে।" });
  const step = (win.end - win.start) / Math.max(1, raws.length);
  const scenes: Scene[] = [];
  raws.forEach((r, i) => {
    const start = timed === raws.length ? Math.max(0, r.start!) : win.start + i * step;
    if (start >= o.duration) {
      notes.push({ en: `Scene ${i + 1} started after the audio ended and was left out.`, bn: `দৃশ্য ${toBnDigits(i + 1)} অডিও শেষ হওয়ার পরে শুরু হয়েছিল, তাই বাদ গেছে।` });
      return;
    }
    const parsed = SceneSchema.safeParse({ ...r, start, end: Math.max(start + 0.1, r.end ?? start + step) });
    if (parsed.success) scenes.push(parsed.data);
    else notes.push({ en: `Scene ${i + 1} was skipped: ${parsed.error.issues[0]?.message ?? "invalid"}`, bn: `দৃশ্য ${toBnDigits(i + 1)} বাদ গেছে, কারণ এর তথ্য ঠিক ছিল না।` });
  });
  if (!scenes.length) throw new Error("None of the scenes in this JSON could be used.");
  const ref = (s: string) => (s.startsWith("#") ? (scenes.find((x) => x.id === raws[Number(s.slice(1)) - 1]?.id)?.id ?? "") : s);
  for (const s of scenes) {
    s.goto = s.goto.map(ref);
    s.next = ref(s.next);
  }
  const lastEnd = Math.max(...scenes.map((s) => s.end));
  if (!o.window && Math.abs(lastEnd - o.duration) > 1.5) notes.push({ en: `Scenes ended at ${lastEnd.toFixed(1)}s and the audio at ${o.duration.toFixed(1)}s. The timing was stretched to match.`, bn: `দৃশ্য শেষ হয়েছিল ${toBnDigits(lastEnd.toFixed(1))} সেকেন্ডে, অডিও ${toBnDigits(o.duration.toFixed(1))} সেকেন্ডে। সময় মিলিয়ে নেওয়া হয়েছে।` });
  return { scenes: o.window ? scenes : fitTimeline(scenes, o.duration, o.words), notes };
}
