import { loadProjectImages } from "../images";
import { ensureFonts } from "../renderer/fonts";
import { renderFrame } from "../renderer/renderFrame";
import { DIMENSIONS, type Aspect, type Scene, type VideoProject } from "../schema";
import { getTheme } from "../themes/registry";

/** Hooks make the best covers: a question first, then a big number, then a title. */
export function bestCover(p: VideoProject): Scene | null {
  const rank = ["question-hook", "big-stat", "progress-ring", "hero-title", "myth-fact", "quote", "comparison"];
  return [...p.scenes].sort((a, b) => (rank.indexOf(a.layout) + 9) % 9 - ((rank.indexOf(b.layout) + 9) % 9) || a.start - b.start)[0] ?? null;
}

/** One scene, held at the point where its entrance has finished, with no captions or progress bar. */
export function coverProject(p: VideoProject, scene: Scene, aspect: Aspect, headline?: string): { project: VideoProject; time: number } {
  const held: Scene = { ...scene, start: 0, end: 8, headline: headline ?? scene.headline, transition: "cut", layout: scene.layout === "kinetic-text" ? "hero-title" : scene.layout };
  return { project: { ...p, aspect, duration: 8, scenes: [held], words: [], options: { ...p.options, captions: false, progressBar: false, waveform: false } }, time: 5 };
}

export async function renderStill(p: VideoProject, time: number, width?: number, type = "image/png"): Promise<Blob> {
  const { w, h } = DIMENSIONS[p.aspect];
  const s = (width ?? w) / w;
  const [images] = await Promise.all([loadProjectImages(p), ensureFonts(p.themeId)]);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * s);
  canvas.height = Math.round(h * s);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(s, s);
  renderFrame(ctx, p, getTheme(p.themeId), time, { images });
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("The picture could not be made."))), type, 0.86));
}

export async function projectThumb(p: VideoProject): Promise<Blob | null> {
  const scene = p.scenes[0];
  if (!scene) return null;
  return renderStill(p, Math.min(scene.end - 0.05, scene.start + 2.4), p.aspect === "16:9" ? 480 : 300, "image/jpeg").catch(() => null);
}
