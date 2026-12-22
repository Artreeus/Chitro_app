import { SceneSchema, uid, type LayoutKind, type Scene, type TransitionKind, type Word } from "../schema";
import { normalizeWord } from "../audio/align";
import { toBnDigits } from "../format";
import { pickIcon } from "../iconWords";
import { fitTimeline } from "./scenes";

/** A storyboard with no AI at all: free, offline and instant. Rules read the script's own cues. */

const CTA = /follow|subscribe|share|comment|like this|link in bio|ফলো|সাবস্ক্রাইব|শেয়ার|কমেন্ট|লাইক|সঙ্গে থাকুন|সাথে থাকুন/i;
const STOP = new Set("the a an and or but is are was were be to of in on at for with your you we they it this that can not have has will from what how why when because until while others some most which then first second third so এই এবং কিন্তু এর ও যে কি না হয় করে জন্য আমি আপনি আপনার আমরা একটি এক থেকে সেই তার আর".split(" "));

function keyword(text: string): string {
  const words = text.split(/\s+/).map((w) => w.replace(/^[\p{P}]+|[\p{P}]+$/gu, "")).filter((w) => w && !STOP.has(w.toLowerCase()));
  return words.sort((a, b) => normalizeWord(b).length - normalizeWord(a).length)[0] ?? "";
}

const tidyEnd = (t: string) => t.replace(/[\s,;:।.—–-]+$/u, "").trim();
const capital = (t: string) => t.replace(/^\p{Ll}/u, (c) => c.toUpperCase());

function splitTitle(text: string): { headline: string; subtitle: string } {
  const clean = tidyEnd(text);
  const two = /^(.{6,68}?)[.।]\s+(.{4,})$/u.exec(clean);
  if (two) return { headline: two[1], subtitle: two[2] };
  if (clean.length <= 68) return { headline: clean, subtitle: "" };
  const cuts = [...clean.matchAll(/[,;:—–]\s/g)].map((m) => m.index).filter((i) => i > 14 && i < 80);
  const cut = cuts.sort((a, b) => Math.abs(a - clean.length / 2) - Math.abs(b - clean.length / 2))[0];
  if (cut) return { headline: clean.slice(0, cut), subtitle: capital(clean.slice(cut + 1).trim()) };
  return { headline: clean, subtitle: "" };
}

/** One idea on screen: usually a sentence, sometimes half of a long one. */
interface Beat {
  text: string;
  start: number;
  /** When the next idea begins, so pauses count as reading time. */
  next: number;
}

const ENDS = /[.!?।…]["'”’)]*$/;

function beatsOf(words: Word[], duration: number): Beat[] {
  const groups: Word[][] = [[]];
  words.forEach((w, i) => {
    groups[groups.length - 1].push(w);
    if (ENDS.test(w.text) && i < words.length - 1) groups.push([]);
  });
  // A sentence that would fill the screen for too long is cut at the comma nearest its middle.
  const cut = (g: Word[]): Word[][] => {
    const len = g[g.length - 1].end - g[0].start;
    if (len < 7.5 || g.length < 8) return [g];
    const middle = g[0].start + len / 2;
    const score = (i: number) => Math.abs(g[i].end - middle) - (/[,;:—]$/.test(g[i].text) ? len * 0.25 : 0);
    let best = 3;
    for (let i = 3; i < g.length - 4; i++) if (score(i) < score(best)) best = i;
    return [...cut(g.slice(0, best + 1)), ...cut(g.slice(best + 1))];
  };
  const parts = groups.filter((g) => g.length).flatMap(cut);
  return parts.map((g, i) => ({ text: g.map((w) => w.text).join(" "), start: g[0].start, next: parts[i + 1]?.[0].start ?? duration }));
}

/** "First, ...", "Second, ...": sentences that belong on one screen as numbered steps. */
const ORDINAL = /^(first(?:ly)?|second(?:ly)?|third(?:ly)?|fourth|fifth|next|then|after that|finally|lastly|step \d+|প্রথমে|প্রথমত|দ্বিতীয়ত|তৃতীয়ত|চতুর্থত|এরপর|তারপর|পরে|সবশেষে|শেষে)(?=[\s,:])[\s,:]*/iu;
const OPENS = /^(first|step 1|প্রথম)/iu;

/** "In 1971, ...", "১৯৭১ সালে ...": sentences that belong on one timeline. */
const DATED = /^(?:(?:in|by|on|since)\s+)?(?:the\s+)?(\d{4}s?|[০-৯]{4})(?:\s*(?:সালের|সালেই|সালে|সাল|খ্রিস্টাব্দে))?[,\s]+(.{6,80})$/iu;
const MYTH = /^(?:myth|ভুল ধারণা|মিথ)\s*[:,–—-]\s*(.{4,78})$/iu;
const FACT = /^(?:fact|truth|the truth|reality|সত্য|সত্যি|আসল কথা|বাস্তবতা)\s*[:,–—-]\s*(.{2,78})$/iu;

/** `cut` is the theme's favourite transition. It takes every other cut, so the video keeps one signature. */
export function offlineStoryboard(words: Word[], duration: number, cut?: TransitionKind): Scene[] {
  const beats = beatsOf(words, duration);
  if (!beats.length) return [];
  const moves: TransitionKind[] = cut ? [cut, "zoom-pop", cut, "push", cut, "slide-up"] : ["slide-up", "zoom-pop", "wipe", "push", "slide-left", "iris"];
  const scenes: Scene[] = [];
  let plain = 0;
  let shares = 0;
  let lists = 0;
  const add = (b: { start: number; next: number }, text: string, layout: LayoutKind, extra: object = {}) => {
    const { headline, subtitle } = splitTitle(text);
    scenes.push(SceneSchema.parse({ id: uid("sc"), start: b.start, end: Math.max(b.next, b.start + 0.2), transition: moves[scenes.length % moves.length], layout, headline, subtitle, highlight: keyword(headline), icon: pickIcon(text), ...extra }));
  };

  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const text = b.text;
    const length = b.next - b.start;

    // Numbered steps, with the line before them as the title when it introduces them.
    const ahead = beats[i + 1];
    const intro = !ORDINAL.test(text) && !!ahead && OPENS.test(ahead.text) && text.length < 60;
    const from = intro ? i + 1 : i;
    if (intro || OPENS.test(text)) {
      let to = from;
      while (to < beats.length && to - from < 5 && ORDINAL.test(beats[to].text)) to++;
      const items = beats.slice(from, to).map((x) => capital(tidyEnd(x.text.replace(ORDINAL, ""))));
      if (items.length >= 2 && beats[to - 1].next - b.start < 19 && items.every((x) => x && x.length < 90)) {
        const bn = /[\u0980-\u09FF]/.test(text);
        add({ start: b.start, next: beats[to - 1].next }, intro ? text : bn ? `${toBnDigits(items.length)}টি সহজ ধাপ` : `${items.length} simple steps`, "steps", { items, subtitle: "", icon: "list-ordered" });
        i = to - 1;
        continue;
      }
    }

    const myth = MYTH.exec(tidyEnd(text));
    const fact = myth && ahead ? FACT.exec(tidyEnd(ahead.text)) : null;
    if (myth && fact) {
      add({ start: b.start, next: ahead.next }, text, "myth-fact", { headline: "", subtitle: "", highlight: "", comparison: { leftTitle: capital(myth[1]), leftItems: [], rightTitle: capital(fact[1]), rightItems: [] }, icon: "scale" });
      i++;
      continue;
    }

    if (DATED.test(tidyEnd(text)) && ahead && DATED.test(tidyEnd(ahead.text))) {
      let to = i;
      while (to < beats.length && to - i < 5 && beats[to].next - b.start < 19 && DATED.test(tidyEnd(beats[to].text))) to++;
      if (to - i >= 2) {
        const items = beats.slice(i, to).map((x) => DATED.exec(tidyEnd(x.text))!).map((m) => `${m[1]}: ${capital(m[2])}`);
        const bn = /[\u0980-\u09FF]/.test(text);
        add({ start: b.start, next: beats[to - 1].next }, text, "timeline", { headline: bn ? "এক নজরে ঘটনাক্রম" : "How it unfolded", subtitle: "", highlight: bn ? "ঘটনাক্রম" : "unfolded", items, icon: "milestone" });
        i = to - 1;
        continue;
      }
    }

    // A sentence too short to read alone joins the one after it, unless it asks something.
    if (length < 1.5 && ahead && ahead.next - b.start < 7 && !/\?/.test(text) && !ORDINAL.test(ahead.text)) {
      beats[i + 1] = { text: `${text} ${ahead.text}`, start: b.start, next: ahead.next };
      continue;
    }

    if (i === beats.length - 1 && CTA.test(text)) {
      add(b, text, "cta", { icon: "bell", subtitle: "" });
      continue;
    }
    // "Which is best: tea, coffee or water?" is a poll waiting to happen.
    const poll = /^(.{4,90}?):\s+(.+)\?$/u.exec(text.trim());
    const choices = poll?.[2].split(/,\s*(?:or\s+|নাকি\s+)?|\s+(?:or|নাকি|না কি)\s+/i).map((s) => capital(s.trim())).filter(Boolean) ?? [];
    if (poll && choices.length >= 2 && choices.length <= 4 && choices.every((c) => c.split(" ").length <= 5)) {
      add(b, text, "quiz", { headline: `${poll[1]}?`, subtitle: "", highlight: keyword(poll[1]), items: choices, icon: "circle-question-mark" });
      continue;
    }
    if (/\?["'”’)]*$/.test(text)) {
      add(b, text, "question-hook", { icon: "circle-question-mark" });
      continue;
    }
    const number = /(?:[$৳€£]\s?)?[\d০-৯][\d০-৯,.]*\s?(?:%|শতাংশ|percent|s\b|k\b|m\b|x\b|\+)?/i.exec(text)?.[0].trim().replace(/[,.]$/, "");
    const year = number && /^(1[0-9]|20|১[০-৯]|২০)[\d০-৯]{2}$/.test(number);
    if (number && (year || /[%+$৳]|শতাংশ|percent/i.test(number) || normalizeWord(number).length >= 2)) {
      const ring = /[%]|শতাংশ|percent/i.test(number) && ++shares % 2 === 0;
      add(b, text, ring ? "progress-ring" : "big-stat", { stat: { value: number.replace(/\s?(শতাংশ|percent)/i, "%"), label: "" }, headline: tidyEnd(text).slice(0, 160), subtitle: "" });
      continue;
    }
    // "Title: one, two, three", or a plain run of short items.
    const [lead, tail] = /^(.{3,60}?):\s+(.+)$/.exec(tidyEnd(text))?.slice(1) ?? ["", tidyEnd(text)];
    const list = tail.split(/,\s+(?:and\s+|এবং\s+|ও\s+)?|;\s+|\s+(?:and|এবং)\s+/).map((s) => capital(s.trim())).filter(Boolean);
    if (list.length >= 3 && list.length <= 6 && list.every((s) => s.split(" ").length <= (lead ? 6 : 3))) {
      add(b, text, ++lists % 2 === 0 ? "feature-grid" : "bullet-list", { headline: lead, items: list.slice(0, 5), subtitle: "", highlight: keyword(lead) });
      continue;
    }
    if (/^["'“‘]/.test(text)) {
      add(b, text, "quote", { headline: tidyEnd(text).replace(/^["'“‘]+|["'”’]+$/g, ""), subtitle: "" });
      continue;
    }
    plain++;
    add(b, text, plain % 2 === 0 && scenes.at(-1)?.layout !== "kinetic-text" ? "kinetic-text" : "hero-title");
  }
  return fitTimeline(scenes, duration, words);
}
