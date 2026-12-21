import type { SolidEngine } from "./engine";

/**
 * The door to the 3D engine. three.js is large, so it is only fetched when a 3D theme is on screen.
 * Until then, and on machines without WebGL, `solid()` is null and painters draw a flat version.
 */
let engine: SolidEngine | null = null;
let job: Promise<void> | null = null;

export const solid = (): SolidEngine | null => (engine?.alive ? engine : null);

export function loadSolid(): Promise<void> {
  if (engine?.alive) return Promise.resolve();
  if (typeof document === "undefined" || typeof WebGL2RenderingContext === "undefined") return Promise.resolve();
  job ??= import("./engine")
    .then((m) => {
      engine = new m.SolidEngine();
    })
    .catch((e) => console.warn("3D is not available here, so 3D themes are drawn flat.", e))
    .finally(() => {
      job = null;
    });
  return job;
}
