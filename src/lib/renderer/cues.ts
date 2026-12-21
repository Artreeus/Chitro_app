import { normalizeWord } from "../audio/align";
import type { Scene, Word } from "../schema";

/** Same word, or the same stem: "glass" and "glasses", "পানি" and "পানির". */
function alike(a: string, b: string): boolean {
  if (a === b) return true;
  const n = Math.min(a.length, b.length);
  return n >= 4 && Math.abs(a.length - b.length) <= 4 && a.slice(0, n) === b.slice(0, n);
}

const SMALL = new Set("a an the of to in on at and or is are be it you your i we for with ও এবং একটি এক এই সেই".split(" "));

/**
 * When each item of a scene is spoken, in seconds after the scene begins. An item is matched to the
 * narration by the words they share, in order. `null` means the voice never says these items, so
 * the caller keeps its own rhythm.
 */
export function spokenTimes(scene: Scene, words: Word[], items: string[]): number[] | null {
  const said = words.filter((w) => w.start >= scene.start - 0.05 && w.start < scene.end - 0.05);
  if (!said.length || !items.length) return null;
  const heard = said.map((w) => normalizeWord(w.text));
  const found: (number | null)[] = [];
  let from = 0;
  for (const item of items) {
    const all = item.split(/\s+/).map(normalizeWord).filter(Boolean);
    const keys = all.filter((k) => !SMALL.has(k));
    const want = keys.length ? keys : all;
    let best = 0;
    let at = -1;
    for (let p = from; p < heard.length; p++) {
      if (!want.some((k) => alike(k, heard[p]))) continue;
      const window = heard.slice(p, p + all.length + 4);
      const hits = want.filter((k) => window.some((h) => alike(k, h))).length;
      if (hits > best) {
        best = hits;
        at = p;
      }
    }
    if (at < 0 || best < Math.max(1, want.length * 0.5)) {
      found.push(null);
      continue;
    }
    from = at + 1;
    // "drink one glass" should appear on "drink", even when the item only says "One glass".
    let lead = at;
    while (lead > 0 && at - lead < 3 && !/[.,!?;:।…]["'”’)]*$/.test(said[lead - 1].text)) lead--;
    const opens = lead === 0 || /[.,!?;:।…]["'”’)]*$/.test(said[lead - 1].text);
    found.push(said[opens ? lead : at].start - scene.start);
  }
  const hits = found.filter((x) => x !== null).length;
  if (hits < Math.max(items.length > 1 ? 2 : 1, items.length * 0.6)) return null;

  // Items the voice skipped land evenly between their neighbours.
  const last = Math.max(0.3, scene.end - scene.start - 0.9);
  const out: number[] = [];
  for (let i = 0; i < items.length; i++) {
    let t = found[i];
    if (t === null) {
      const next = found.findIndex((x, j) => j > i && x !== null);
      const before = out[i - 1] ?? 0.2;
      t = next < 0 ? before + 0.5 : before + (found[next]! - before) / (next - i + 1);
    }
    // A touch early, so the eye arrives with the ear.
    out.push(Math.max(0.3, Math.min(t - 0.12, last), (out[i - 1] ?? 0) + 0.12));
  }
  return out;
}

const memo = new WeakMap<Scene, { words: Word[]; key: string; times: number[] | null }>();
/** `spokenTimes`, remembered per scene because it is asked for on every frame. */
export function cuesFor(scene: Scene, words: Word[], items: string[]): number[] | null {
  const key = items.join("\n");
  const known = memo.get(scene);
  if (known && known.words === words && known.key === key) return known.times;
  const times = spokenTimes(scene, words, items);
  memo.set(scene, { words, key, times });
  return times;
}

const peaks = new WeakMap<Scene, { words: Word[]; phrase: string; at: number | null }>();
/** When the voice reaches the highlighted words, in seconds after the scene begins. */
export function highlightTime(scene: Scene, words: Word[]): number | null {
  if (!words.length || !scene.highlight) return null;
  const known = peaks.get(scene);
  if (known && known.words === words && known.phrase === scene.highlight) return known.at;
  const keys = scene.highlight.split(/\s+/).map(normalizeWord).filter((k) => k && !SMALL.has(k));
  const hit = words.find((w) => w.start >= scene.start + 0.25 && w.start < scene.end - 0.3 && keys.some((k) => alike(k, normalizeWord(w.text))));
  const at = hit ? hit.start - scene.start : null;
  peaks.set(scene, { words, phrase: scene.highlight, at });
  return at;
}

/** The last time the voice says `answer` in this scene, once `after` seconds have passed. */
export function answerTime(scene: Scene, words: Word[], answer: string, after: number): number | null {
  const all = answer.split(/\s+/).map(normalizeWord).filter(Boolean);
  const keys = all.filter((k) => !SMALL.has(k));
  const want = keys.length ? keys : all;
  const hit = words.findLast((w) => w.start >= scene.start + after && w.start < scene.end - 0.2 && want.some((k) => alike(k, normalizeWord(w.text))));
  return hit ? hit.start - scene.start : null;
}

/** How far a connecting line has travelled when it should touch each item as that item appears. */
export function trail(times: number[], lt: number): number {
  const n = times.length;
  if (n < 2) return 1;
  if (lt <= times[0]) return 0;
  for (let i = 1; i < n; i++) {
    if (lt < times[i]) {
      const start = Math.max(times[i - 1], times[i] - 0.7);
      return (i - 1 + Math.max(0, (lt - start) / Math.max(0.01, times[i] - start))) / (n - 1);
    }
  }
  return 1;
}
