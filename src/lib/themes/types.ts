import { z } from "zod";
import { FINISHES, SOLID_ENTERS, WORLDS } from "../renderer/solid/kinds";
import { LAYOUTS, TRANSITIONS } from "../schema";

/** Background painters. Each one is a pure function of time in renderer/background.ts. */
export const LAYER_KINDS = [
  "blobs", "grid", "dots", "grain", "vignette", "bars-diagonal", "gold-frame", "blueprint-frame",
  "question-marks", "constellation", "bubbles", "feed-lines", "starburst", "halftone", "code-rain",
  "scanlines", "chalk-smudge", "doodles", "alpona", "notebook", "stickers", "neon-frame", "newsprint",
  "masthead", "arch", "lattice", "crescent", "sun-glow", "storybook", "pixel-sky", "pixel-city", "velvet",
  "editorial-rule", "corner-shape", "synth-sky", "synth-horizon", "heritage", "light-sweep",
  // Modern set, painted in renderer/backdrops.ts
  "mesh", "aurora", "ripples", "orb", "glass-orbs", "bento", "marquee", "shapes", "paper-waves", "shards",
  "swiss", "y2k", "grain-sun", "market", "rickshaw", "light-leak", "film-grain", "letterbox",
  // A real 3D scene, drawn by renderer/solid
  "world",
] as const;
export type LayerKind = (typeof LAYER_KINDS)[number];

export const LayerSchema = z.object({
  kind: z.enum(LAYER_KINDS),
  color: z.string().optional(),
  color2: z.string().optional(),
  color3: z.string().optional(),
  opacity: z.number().min(0).max(1).optional(),
  size: z.number().optional(),
  count: z.number().optional(),
  speed: z.number().optional(),
  world: z.enum(WORLDS).optional(),
  colors: z.array(z.string()).optional(),
  points: z.array(z.object({ x: z.number(), y: z.number(), r: z.number(), color: z.string() })).optional(),
});
export type Layer = z.infer<typeof LayerSchema>;

export const FontSpecSchema = z.object({
  latin: z.string(),
  latinWeight: z.number(),
  bengali: z.string(),
  bengaliWeight: z.number(),
  /** Letter spacing in em. Applied to Latin only: spacing would break the Bangla headstroke. */
  tracking: z.number().default(0),
  upper: z.boolean().default(false),
  leading: z.number().default(1.1),
  /** Relative size, for faces that run very wide or very small. */
  scale: z.number().default(1),
});
export type FontSpec = z.infer<typeof FontSpecSchema>;

const PaletteSchema = z.object({
  text: z.string(),
  muted: z.string(),
  accent: z.string(),
  accent2: z.string(),
  hlBg: z.string(),
  hlText: z.string(),
  card: z.string(),
  cardBorder: z.string(),
  cardText: z.string(),
  cardMuted: z.string(),
  captionBg: z.string(),
  captionText: z.string(),
  captionActive: z.string(),
});
const StopsSchema = z.array(z.object({ at: z.number(), color: z.string() })).min(1);

/** A second colourway of the same theme. Scenes take turns, so each cut also changes the colour. */
export const LookSchema = z.object({
  mode: z.enum(["dark", "light"]).optional(),
  palette: PaletteSchema.partial().default({}),
  stops: StopsSchema.optional(),
  /** Replaces colours of background layers, by position in the layer list. */
  layers: z.array(LayerSchema.partial()).optional(),
});

export const ThemeConfigSchema = z.object({
  id: z.string(),
  no: z.number().int(),
  name: z.object({ en: z.string(), bn: z.string() }),
  blurb: z.object({ en: z.string(), bn: z.string() }),
  tags: z.array(z.enum(["minimal", "bold", "luxury", "playful", "tech", "cultural", "editorial", "neon", "modern", "3d"])),
  mode: z.enum(["dark", "light"]),
  palette: PaletteSchema,
  background: z.object({
    type: z.enum(["linear", "radial"]),
    angle: z.number().default(180),
    stops: StopsSchema,
    layers: z.array(LayerSchema).default([]),
  }),
  /** Extra colourways that take turns with the main one, scene by scene. */
  looks: z.array(LookSchema).default([]),
  /** Which colourway this is. Set by `lookFor`, never written by hand. */
  look: z.number().int().optional(),
  /** Layers painted over the scene, such as film grain. */
  foreground: z.array(LayerSchema).default([]),
  type: z.object({
    display: FontSpecSchema,
    body: FontSpecSchema,
    highlight: z.enum(["pill", "marker", "underline", "color", "box", "glow", "scribble", "gradient", "tape", "circle"]),
    effect: z.enum(["none", "soft-shadow", "glow", "outline", "chrome", "stack", "chalk", "gold", "pixel-shadow", "gradient", "extrude", "hollow", "silver", "split", "solid"]),
    /** How letters and icons look and arrive when they are solid objects. */
    solid: z
      .object({
        finish: z.enum(FINISHES),
        enter: z.enum(SOLID_ENTERS),
        side: z.string().optional(),
        shadow: z.number().min(0).max(1),
        shade: z.string(),
        lift: z.number(),
        glow: z.string().optional(),
        sky: z.tuple([z.string(), z.string()]).optional(),
      })
      .optional(),
    tilt: z.number().default(0),
    align: z.enum(["center", "left"]).default("center"),
  }),
  chrome: z.object({
    card: z.enum(["glass", "solid", "outline", "gold", "terminal", "paper", "comic", "neon", "pixel", "chalk", "flat", "brutal", "liquid", "cutout", "aura", "slab"]),
    radius: z.number(),
    icon: z.enum(["glass-tile", "circle", "ring", "plain", "sticker", "terminal", "pixel", "doodle", "burst", "square", "orb", "brutal", "tint", "solid"]),
  }),
  motion: z.object({
    preset: z.enum(["rise", "mask", "spring", "slide", "type", "slam", "step", "flicker", "write", "drop", "cascade", "focus", "pop", "stretch", "whip", "glitch", "flip", "swing"]),
    stagger: z.number(),
    camera: z.enum(["drift", "push", "sway", "float"]).default("drift"),
    /** The transition this theme likes best. Templates and the offline storyboard start from it. */
    cut: z.enum(TRANSITIONS).optional(),
  }),
  particles: z.object({
    kind: z.enum(["dust", "sparkle", "petal", "square", "ring", "ember", "none"]),
    color: z.string(),
    count: z.number(),
  }),
  /** Extra room, in pixels on a 1080 canvas, that frames and mastheads need. */
  inset: z.object({ top: z.number(), right: z.number(), bottom: z.number(), left: z.number() }),
  sample: z.object({
    layout: z.enum(LAYOUTS),
    icon: z.string(),
    en: z.object({ headline: z.string(), subtitle: z.string(), highlight: z.string() }),
    bn: z.object({ headline: z.string(), subtitle: z.string(), highlight: z.string() }),
    stat: z.string().optional(),
  }),
});
export type ThemeLook = z.infer<typeof LookSchema>;
export type ThemeConfig = z.infer<typeof ThemeConfigSchema>;
export type ThemeInput = z.input<typeof ThemeConfigSchema>;
