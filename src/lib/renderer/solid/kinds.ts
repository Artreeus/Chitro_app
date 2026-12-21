/** The vocabulary of the 3D themes. Kept apart from the engine so that themes stay plain data. */
export const FINISHES = ["puffy", "chrome", "clay", "block", "gold", "neon", "paper", "jelly"] as const;
export type Finish = (typeof FINISHES)[number];

export const WORLDS = ["balloons", "liquid", "toys", "city", "tunnel", "stage", "planet", "alpona", "bubbles", "ribbon", "ocean", "village", "arcade", "fireworks"] as const;
export type WorldKind = (typeof WORLDS)[number];

export const SOLID_ENTERS = ["inflate", "drop", "fly", "rise", "spin", "slam"] as const;
export type SolidEnter = (typeof SOLID_ENTERS)[number];

export interface SolidType {
  finish: Finish;
  enter: SolidEnter;
  /** Colour of the sides. Left out, it is a darker shade of the face. */
  side?: string;
  /** Strength and colour of the shadow that falls on the backdrop. */
  shadow: number;
  shade: string;
  /** How far the letters float above that backdrop, in letter heights. */
  lift: number;
  /** Tint of the reflections in chrome. */
  glow?: string;
  sky?: [string, string];
}
