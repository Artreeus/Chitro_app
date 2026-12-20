import { z } from "zod";

/* ------------------------------------------------------------------ enums */

export const LAYOUTS = [
  "hero-title",
  "big-stat",
  "bullet-list",
  "quote",
  "comparison",
  "question-hook",
  "cta",
  "chat-bubble",
  "search-bar",
  "bar-chart",
  "steps",
  "kinetic-text",
  "feature-grid",
  "progress-ring",
  "line-chart",
  "timeline",
  "notifications",
  "social-post",
  "myth-fact",
  "quiz",
  "choice",
  "flip-cards",
  "before-after",
  "countdown",
  "price-card",
  "wheel",
  "gift-box",
  "carousel",
  "cube",
] as const;
export type LayoutKind = (typeof LAYOUTS)[number];

export const TRANSITIONS = ["fade", "slide-up", "zoom-pop", "wipe", "slide-left", "iris", "push", "whip", "panels", "liquid", "split", "tiles", "glitch", "flash", "cut"] as const;
export type TransitionKind = (typeof TRANSITIONS)[number];

export const ASPECTS = ["9:16", "16:9", "1:1"] as const;
export type Aspect = (typeof ASPECTS)[number];

export const DIMENSIONS: Record<Aspect, { w: number; h: number }> = {
  "9:16": { w: 1080, h: 1920 },
  "16:9": { w: 1920, h: 1080 },
  "1:1": { w: 1080, h: 1080 },
};

export const CAPTION_STYLES = ["karaoke", "pill", "pop", "classic", "reveal", "word", "boxed", "glow"] as const;
export type CaptionStyle = (typeof CAPTION_STYLES)[number];

/** How much the camera moves: gentle drift, small pushes on key words, or full energy. */
export const ENERGIES = ["calm", "lively", "max"] as const;
export type Energy = (typeof ENERGIES)[number];

export const MUSIC_MOODS = ["none", "calm", "uplift", "focus", "epic", "lofi", "playful"] as const;
export type MusicMood = (typeof MUSIC_MOODS)[number];

/* ------------------------------------------------------------------ scene */

export const StatSchema = z.object({
  value: z.string().max(24),
  label: z.string().max(120).default(""),
});

export const ComparisonSchema = z.object({
  leftTitle: z.string().max(80),
  leftItems: z.array(z.string().max(140)).max(4).default([]),
  rightTitle: z.string().max(80),
  rightItems: z.array(z.string().max(140)).max(4).default([]),
});

export const MessageSchema = z.object({
  from: z.enum(["them", "me"]),
  text: z.string().max(220),
});

export const BarSchema = z.object({
  label: z.string().max(60),
  value: z.number().finite(),
});

export const SceneSchema = z
  .object({
    id: z.string().min(1),
    start: z.number().min(0),
    end: z.number().positive(),
    layout: z.enum(LAYOUTS),
    transition: z.enum(TRANSITIONS).default("fade"),
    headline: z.string().max(220).default(""),
    subtitle: z.string().max(320).default(""),
    highlight: z.string().max(100).default(""),
    icon: z.string().max(60).default("sparkles"),
    stat: StatSchema.optional(),
    items: z.array(z.string().max(160)).max(6).default([]),
    /** One icon per item, for scene types that show them. Missing ones are chosen from the words. */
    itemIcons: z.array(z.string().max(60)).max(6).default([]),
    /** Which item is right in a quiz, counted from 0. -1 asks without telling. */
    answer: z.number().int().min(-1).max(5).default(-1),
    /** What stands on the back of each item, for cards that turn over. */
    details: z.array(z.string().max(200)).max(6).default([]),
    /** For a choice: the scene each item leads to. Empty means the scene that follows. */
    goto: z.array(z.string().max(60)).max(6).default([]),
    /** Interactive videos only: where to go after this scene. A scene id, "end", or empty for the one that follows. */
    next: z.string().max(60).default(""),
    /** What the button opens in an interactive video. */
    url: z.string().max(500).default(""),
    comparison: ComparisonSchema.optional(),
    messages: z.array(MessageSchema).max(5).default([]),
    bars: z.array(BarSchema).max(6).default([]),
    unit: z.string().max(12).default(""),
    attribution: z.string().max(100).default(""),
    button: z.string().max(60).default(""),
    imageId: z.string().nullable().default(null),
    /** The "after" picture of a before-and-after scene. */
    image2Id: z.string().nullable().default(null),
    imageMode: z.enum(["background", "card"]).default("background"),
  })
  .refine((s) => s.end > s.start, { message: "Scene end must be after its start", path: ["end"] });
export type Scene = z.infer<typeof SceneSchema>;

/* ----------------------------------------------------------------- project */

export const WordSchema = z.object({
  text: z.string(),
  start: z.number(),
  end: z.number(),
});
export type Word = z.infer<typeof WordSchema>;

export const ProjectOptionsSchema = z.object({
  captions: z.boolean().default(true),
  captionStyle: z.enum(CAPTION_STYLES).default("karaoke"),
  particles: z.boolean().default(true),
  progressBar: z.boolean().default(true),
  waveform: z.boolean().default(false),
  handle: z.string().max(60).default(""),
  logoId: z.string().nullable().default(null),
  accent: z.string().nullable().default(null),
  energy: z.enum(ENERGIES).default("lively"),
});
export type ProjectOptions = z.infer<typeof ProjectOptionsSchema>;

export const AudioMixSchema = z.object({
  voiceVolume: z.number().min(0).max(1.5).default(1),
  /** Rumble filter, gentle compression and level matching for the voice. */
  polish: z.boolean().default(true),
  music: z.enum(MUSIC_MOODS).default("none"),
  musicVolume: z.number().min(0).max(1).default(0.35),
  ducking: z.boolean().default(true),
  sfx: z.boolean().default(true),
  sfxVolume: z.number().min(0).max(1).default(0.4),
});
export type AudioMix = z.infer<typeof AudioMixSchema>;

export const VideoProjectSchema = z.object({
  version: z.literal(1).default(1),
  id: z.string().min(1),
  name: z.string().max(160),
  language: z.enum(["en", "bn"]),
  aspect: z.enum(ASPECTS),
  themeId: z.string(),
  script: z.string(),
  audioId: z.string().nullable().default(null),
  duration: z.number().min(0),
  words: z.array(WordSchema).default([]),
  scenes: z.array(SceneSchema).default([]),
  options: ProjectOptionsSchema,
  mix: AudioMixSchema,
  /** Loudness of the voice sampled 20 times a second, 0 to 1. Drives the voice wave and music ducking. */
  envelope: z.array(z.number()).default([]),
  /** What Whisper heard. Saved so that editing the script re-aligns for free instead of transcribing again. */
  heard: z.array(WordSchema).default([]),
  heardFor: z.string().default(""),
  /** Which audio and script the current word times belong to. */
  timedFor: z.string().default(""),
  step: z.number().int().min(1).max(5).default(1),
  isDemo: z.boolean().default(false),
  createdAt: z.number(),
  updatedAt: z.number(),
});
export type VideoProject = z.infer<typeof VideoProjectSchema>;

export const ENVELOPE_RATE = 20;

/* ------------------------------------------------------------------ helpers */

export function uid(prefix = "id"): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}`;
}

export function blankScene(patch: Partial<Scene> & { start: number; end: number }): Scene {
  return SceneSchema.parse({ id: uid("sc"), layout: "hero-title", ...patch });
}

export function blankProject(patch: Partial<z.input<typeof VideoProjectSchema>> = {}): VideoProject {
  const now = Date.now();
  return VideoProjectSchema.parse({
    id: uid("pr"),
    name: "",
    language: "en",
    aspect: "9:16",
    themeId: "kinetic-poster",
    script: "",
    duration: 0,
    options: {},
    mix: {},
    createdAt: now,
    updatedAt: now,
    ...patch,
  });
}
