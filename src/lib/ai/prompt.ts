import type { Phrase } from "../audio/align";
import type { ChatMessage } from "../cloudflare/client";
import { DIMENSIONS, LAYOUTS, TRANSITIONS, type Scene, type VideoProject } from "../schema";
import { getTheme } from "../themes/registry";

const RULES = `Layouts and the fields each one needs:
- "question-hook": headline (a question)
- "hero-title": headline, subtitle (optional), icon
- "big-stat": stat {"value":"87%","label":""}, headline (what the number means)
- "bullet-list": headline, items (2 to 4 short strings)
- "steps": headline, items (2 to 4 steps in order)
- "comparison": headline, comparison {"leftTitle","leftItems":[],"rightTitle","rightItems":[]}
- "quote": headline (the quote), attribution
- "bar-chart": headline, bars [{"label","value"}] (2 to 5, only numbers the narration says), unit
- "chat-bubble": headline, messages [{"from":"them"|"me","text"}] (2 or 3)
- "search-bar": headline, subtitle (the search being typed), items (up to 3 suggestions)
- "feature-grid": headline, items (3 to 6 features of 1 to 4 words), itemIcons (one Lucide icon per item)
- "progress-ring": stat {"value":"87%","label":""}, headline; best for a percentage
- "line-chart": headline, bars [{"label","value"}] (3 to 6 values over time that the narration says), unit
- "timeline": headline, items (2 to 5, written as "1971: what happened")
- "notifications": headline, items (2 to 4 short alerts, reminders or replies), itemIcons
- "social-post": headline (a short personal statement from the narration), attribution (only a name the narration gives)
- "myth-fact": headline, comparison {"leftTitle":"the wrong belief","rightTitle":"the truth"}
- "quiz": headline (a question), items (2 to 4 choices), answer (the right choice copied exactly, or "" when the narration does not say)
- "flip-cards": headline, items (2 to 4 short questions or terms), details (the answer to each, in the same order)
- "before-after": headline, comparison {"leftTitle","leftItems":[],"rightTitle","rightItems":[]}; for a change over time
- "countdown": stat {"value":"3","label":""}, headline (what is revealed at zero)
- "price-card": headline (the offer), stat {"value":"$9","label":"per month"}, items (what is included), button; only with a price the narration says
- "choice": headline (a question about what to see next), items (2 to 4 options)
- "carousel": headline, items (3 to 6 names of parts, products or places), details (one short line about each, in the same order), itemIcons; 3D cards that turn
- "cube": headline, items (3 or 4 sides of one thing, 1 to 3 words each), details (one short line each), itemIcons
- "wheel": headline, items (3 to 6 prizes or options); only when the narration speaks of luck, prizes or picking at random
- "gift-box": headline, items (1 to 4 surprises); only when the narration speaks of a gift or a surprise
- "kinetic-text": headline only; the narration itself appears word by word
- "cta": headline, button (2 to 4 words)`;

const hint = (seconds: number) => {
  const n = Math.max(2, Math.round(seconds / 4.2));
  return `${Math.max(1, n - 1)} to ${n + 1}`;
};

function system(lang: "en" | "bn"): string {
  return `You are a motion graphics director who storyboards short voiceover videos. You answer with one JSON object and nothing else: no markdown, no comments, no explanation.

${RULES}

Rules:
1. Write every word on screen in ${lang === "bn" ? "Bangla (বাংলা) with correct conjuncts and Bangla digits (০-৯)" : "the same language as the narration"}. Keep "layout", "transition" and "icon" values in English.
2. headline: at most ${lang === "bn" ? "8" : "9"} words. Sum up the line, do not copy a long sentence.
3. highlight: 1 to 3 words copied exactly from the headline.
4. icon: one Lucide icon name in kebab-case, for example "lightbulb", "trending-up", "book-open".
5. transition: one of ${TRANSITIONS.filter((t) => t !== "cut").join(", ")}. Vary them.
6. Never invent facts, numbers, names or quotes. Use only what the narration says.
7. Scenes run in order with no gaps or overlaps. Each start must equal the start time of a narration line. Each scene lasts about 2.5 to 7 seconds.
8. Never use the same layout twice in a row. Use "kinetic-text" at most twice. Use at least 4 different layouts when there are 6 or more scenes, and pick the one that fits the meaning.`;
}

const lines = (ph: Phrase[]) => ph.map((p) => `[${p.start.toFixed(2)}-${p.end.toFixed(2)}] ${p.text}`).join("\n");
const shape = `{"scenes":[{"start":0,"end":3.4,"layout":"question-hook","transition":"fade","headline":"...","subtitle":"","highlight":"...","icon":"..."}]}`;

export interface PromptInput {
  project: VideoProject;
  phrases: Phrase[];
  /** The slice of the video this request covers. */
  from: number;
  to: number;
  part: number;
  parts: number;
}

export function storyboardMessages(i: PromptInput): ChatMessage[] {
  const { project: p, phrases, from, to, part, parts } = i;
  const theme = getTheme(p.themeId);
  const d = DIMENSIONS[p.aspect];
  const place = parts === 1 ? "This is the whole video. Open with a hook and end with a clear close." : part === 0 ? `This is part 1 of ${parts}. Open with a hook. Do not write an ending.` : part === parts - 1 ? `This is the last of ${parts} parts. Do not write a new opening. End with a clear close.` : `This is part ${part + 1} of ${parts}, from the middle. Do not write an opening or an ending.`;
  return [
    { role: "system", content: system(p.language) },
    {
      role: "user",
      content: `Format: ${p.aspect} (${d.w}x${d.h}). Visual style: ${theme.name.en}, ${theme.blurb.en}${theme.motion.cut ? ` Its signature transition is "${theme.motion.cut}": use it for about half of the scenes.` : ""}
${place}
Cover ${from.toFixed(2)} to ${to.toFixed(2)} seconds with ${hint(to - from)} scenes. The first start is ${from.toFixed(2)} and the last end is ${to.toFixed(2)}.

Narration with times in seconds:
${lines(phrases)}

Answer in this shape:
${shape}`,
    },
  ];
}

export function repairMessages(first: ChatMessage[], bad: string, error: string): ChatMessage[] {
  return [...first, { role: "assistant", content: bad.slice(0, 6000) }, { role: "user", content: `That could not be used: ${error} Send the full corrected JSON object again, and only the JSON.` }];
}

export function sceneMessages(p: VideoProject, scene: Scene, said: string): ChatMessage[] {
  return [
    { role: "system", content: system(p.language) },
    {
      role: "user",
      content: `Redesign one scene of a ${p.aspect} video in a fresh way. It runs from ${scene.start.toFixed(2)} to ${scene.end.toFixed(2)}.
Narration during this scene: "${said || p.script.slice(0, 400)}"
It is currently "${scene.layout}" with the headline "${scene.headline}". Choose a different layout that suits the narration better, and write a stronger headline.

Answer in this shape, with exactly one scene:
${shape}`,
    },
  ];
}

/** One self-contained message for ChatGPT, Claude or Gemini. No key and no Neurons needed. */
export function chatModePrompt(p: VideoProject, phrases: Phrase[]): string {
  const [sys, user] = storyboardMessages({ project: p, phrases, from: 0, to: p.duration, part: 0, parts: 1 });
  return `${sys.content}\n\n---\n\n${user.content}\n\nReturn one complete JSON object in a single code block, covering the full ${p.duration.toFixed(2)} seconds.`;
}

/** JSON Schema for Cloudflare JSON Mode. Kept small: every extra field costs output tokens. */
export const STORYBOARD_SCHEMA = {
  type: "object",
  properties: {
    scenes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          start: { type: "number" },
          end: { type: "number" },
          layout: { type: "string", enum: [...LAYOUTS] },
          transition: { type: "string", enum: [...TRANSITIONS] },
          headline: { type: "string" },
          subtitle: { type: "string" },
          highlight: { type: "string" },
          icon: { type: "string" },
          stat: { type: "object", properties: { value: { type: "string" }, label: { type: "string" } }, required: ["value"] },
          items: { type: "array", items: { type: "string" } },
          comparison: {
            type: "object",
            properties: { leftTitle: { type: "string" }, leftItems: { type: "array", items: { type: "string" } }, rightTitle: { type: "string" }, rightItems: { type: "array", items: { type: "string" } } },
            required: ["leftTitle", "rightTitle"],
          },
          messages: { type: "array", items: { type: "object", properties: { from: { type: "string", enum: ["them", "me"] }, text: { type: "string" } }, required: ["from", "text"] } },
          bars: { type: "array", items: { type: "object", properties: { label: { type: "string" }, value: { type: "number" } }, required: ["label", "value"] } },
          itemIcons: { type: "array", items: { type: "string" } },
          answer: { type: "string" },
          details: { type: "array", items: { type: "string" } },
          unit: { type: "string" },
          attribution: { type: "string" },
          button: { type: "string" },
        },
        required: ["start", "end", "layout", "transition", "headline", "highlight", "icon"],
      },
    },
  },
  required: ["scenes"],
};

/* -------------------------------------------------------------- captions */

export const PLATFORMS = ["facebook", "instagram", "youtube", "tiktok"] as const;
export type Platform = (typeof PLATFORMS)[number];
const STYLE: Record<Platform, string> = {
  facebook: "Facebook: 2 or 3 short paragraphs and a question that invites comments. 3 to 5 hashtags.",
  instagram: "Instagram Reels: a strong first line, 2 or 3 short lines, one call to action. 8 to 12 hashtags.",
  youtube: "YouTube: a title of at most 70 characters, then a description of 2 or 3 sentences. 5 to 8 hashtags.",
  tiktok: "TikTok: one or two punchy lines. 4 to 6 hashtags.",
};

export function captionMessages(p: VideoProject, platform: Platform): ChatMessage[] {
  const bn = p.language === "bn";
  return [
    { role: "system", content: `You write social media posts for short videos in ${bn ? "natural, everyday Bangla (বাংলা)" : "clear, natural English"}. Use only facts from the script. No clickbait and no invented claims. Answer with one JSON object only: {"title":"...","caption":"...","hashtags":["#...","#..."]}` },
    { role: "user", content: `${STYLE[platform]}\n${bn ? "Mix Bangla and English hashtags." : ""}\nVideo title: ${p.name}\nScript:\n${(p.script || p.scenes.map((s) => s.headline).join(". ")).slice(0, 5000)}` },
  ];
}
export const CAPTION_SCHEMA = {
  type: "object",
  properties: { title: { type: "string" }, caption: { type: "string" }, hashtags: { type: "array", items: { type: "string" } } },
  required: ["title", "caption", "hashtags"],
};
