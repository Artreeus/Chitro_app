import { expect } from "vitest";
import { renderFrame } from "@/lib/renderer/renderFrame";
import { DIMENSIONS, type VideoProject } from "@/lib/schema";
import { getTheme } from "@/lib/themes/registry";
import { fakeContext } from "./fakeCanvas";

/** Draws one frame on the strict fake canvas and names the theme and moment when something goes wrong. */
export function draw(p: VideoProject, t: number, note = "") {
  const { w, h } = DIMENSIONS[p.aspect];
  const ctx = fakeContext(w, h);
  try {
    renderFrame(ctx, p, getTheme(p.themeId), t);
  } catch (e) {
    throw new Error(`${p.themeId} ${p.language} ${p.aspect} at ${t}s ${note}: ${e instanceof Error ? e.stack : e}`);
  }
  expect(ctx.depth, `${p.themeId} ${note} leaves the canvas state changed`).toBe(0);
  return ctx;
}
