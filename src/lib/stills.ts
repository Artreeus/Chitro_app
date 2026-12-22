import { sentenceClip, themeSample } from "./demos";
import { SAYINGS } from "./sayings";
import type { Aspect, LayoutKind, VideoProject } from "./schema";
import { TEMPLATES, coverTime, getTemplate, shapeOf, templatePreview } from "./templates";
import { THEMES, getTheme } from "./themes/registry";
import type { Lang } from "./words";

/**
 * Previews are drawn live, but drawing needs fonts and for some themes a 3D engine. Until those are
 * there, a preview shows a ready-made picture of the same moment. `npm run stills` makes them all.
 */
export const stillUrl = (key: string) => `/stills/${key}.webp`;

export interface PosterSpec {
  theme: string;
  layout: LayoutKind;
  aspect: Aspect;
  w: number;
  drop: number;
}
/** The same words, said nine ways. Width is in pixels, drop is the length of the string. */
export const POSTERS: PosterSpec[] = [
  { theme: "balloon-party", layout: "hero-title", aspect: "9:16", w: 218, drop: 22 },
  { theme: "kinetic-poster", layout: "hero-title", aspect: "1:1", w: 268, drop: 58 },
  { theme: "molten-chrome", layout: "hero-title", aspect: "9:16", w: 200, drop: 36 },
  { theme: "toy-studio", layout: "hero-title", aspect: "16:9", w: 390, drop: 18 },
  { theme: "neo-brutalist", layout: "question-hook", aspect: "9:16", w: 212, drop: 48 },
  { theme: "rickshaw-art", layout: "hero-title", aspect: "1:1", w: 252, drop: 26 },
  { theme: "deep-sea", layout: "hero-title", aspect: "9:16", w: 206, drop: 60 },
  { theme: "midnight-horizon", layout: "search-bar", aspect: "16:9", w: 360, drop: 34 },
  { theme: "paper-village", layout: "hero-title", aspect: "9:16", w: 212, drop: 20 },
];
/** A quiet layout only suits the sentence it was made for. */
export const posterClip = (p: PosterSpec, say: string): VideoProject => sentenceClip(say, getTheme(p.theme), p.aspect, p.layout === "question-hook" && !/[?？]\s*$/.test(say) ? "hero-title" : p.layout);

/** The templates that hang on the landing page. */
export const HUNG: { id: string; w: number; drop: number }[] = [
  { id: "lucky-wheel", w: 230, drop: 40 }, { id: "deep-sea", w: 210, drop: 70 }, { id: "flash-sale", w: 250, drop: 30 }, { id: "wedding-invite", w: 220, drop: 58 },
  { id: "match-day", w: 214, drop: 34 }, { id: "thirsty-crow", w: 240, drop: 74 }, { id: "new-year", w: 220, drop: 44 }, { id: "recipe-steps", w: 236, drop: 28 },
  { id: "birthday-party", w: 214, drop: 62 }, { id: "eid-greeting", w: 230, drop: 38 },
];
export const hungClip = (id: string, lang: Lang): VideoProject => ({ ...templatePreview(getTemplate(id)!, lang), aspect: "9:16" });

/** Interactive videos that can be played where they stand. */
export const PLAYED = ["story-path", "lucky-wheel"];
export const playedClip = (id: string, lang: Lang): VideoProject => ({ ...templatePreview(getTemplate(id)!, lang), aspect: "16:9" });
/** The moment a player shows before it is started, without captions. */
export const restingTime = (p: VideoProject) => (p.scenes[0] ? Math.min(2, (p.scenes[0].end - p.scenes[0].start) * 0.75) : 0);

/** Every ready-made picture: its name, the video it is taken from, and when. */
export function allStills(lang: Lang): { key: string; project: VideoProject; at: number }[] {
  const mid = (key: string, project: VideoProject) => ({ key: `${key}-${lang}`, project, at: Math.min(2.6, project.duration) });
  return [
    ...THEMES.map((t) => mid(`theme-${t.id}`, themeSample(t, lang, "9:16"))),
    ...TEMPLATES.map((t) => ({ key: `card-${t.id}-${lang}`, project: { ...templatePreview(t, lang), aspect: shapeOf(t) }, at: coverTime(t, lang) })),
    ...POSTERS.map((p) => mid(`home-${p.theme}`, posterClip(p, SAYINGS[lang][0]))),
    ...HUNG.map((h) => ({ key: `rail-${h.id}-${lang}`, project: hungClip(h.id, lang), at: coverTime(getTemplate(h.id)!, lang) })),
    ...PLAYED.map((id) => playedClip(id, lang)).map((p, i) => ({ key: `play-${PLAYED[i]}-${lang}`, project: { ...p, options: { ...p.options, captions: false } }, at: restingTime(p) })),
  ];
}
