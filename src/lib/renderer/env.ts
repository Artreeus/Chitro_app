import type { Play } from "../play/state";
import type { Energy, Scene, VideoProject } from "../schema";
import type { ThemeConfig } from "../themes/types";
import type { Ctx } from "./math";

/** Camera strength for each energy setting. */
export const POWER: Record<Energy, number> = { calm: 0.4, lively: 1, max: 1.8 };

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Decoded pictures by id. Filled before drawing starts, so a frame never waits for a file. */
export type ImageMap = Map<string, ImageBitmap | HTMLImageElement>;

export interface Env {
  ctx: Ctx;
  W: number;
  H: number;
  theme: ThemeConfig;
  project: VideoProject;
  scene: Scene;
  /** Seconds since the scene began. */
  lt: number;
  dur: number;
  /** Seconds since the video began. */
  t: number;
  box: Box;
  bn: boolean;
  images: ImageMap;
  /** Where a viewer points, from -1 to 1. 3D scenes turn towards it. Never set while exporting. */
  look?: { x: number; y: number };
  /** Set while someone plays the video instead of watching it. */
  play?: Play;
  /** Editor only: every block of words reports where it was drawn. */
  regions?: Region[];
}

/** Where some words stand on the frame. Canvas pixels while drawing, full-size pixels afterwards. */
export interface Region extends Box {
  raw: string;
  /** Words that belong to the whole video and not to the scene. */
  of?: "captions" | "handle";
}
