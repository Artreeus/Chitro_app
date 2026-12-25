import { ensureFonts } from "@/lib/renderer/fonts";
import { renderFrame } from "@/lib/renderer/renderFrame";
import { DIMENSIONS } from "@/lib/schema";
import { allStills } from "@/lib/stills";
import { getTheme } from "@/lib/themes/registry";
import "../src/app/fonts.css";

/** Draws the ready-made pictures for previews. Runs in a browser that `scripts/make-stills.mjs` opens. */
const WIDTH = { "9:16": 440, "1:1": 520, "16:9": 800 };
const q = new URLSearchParams(location.search);

async function main(): Promise<void> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: false })!;
  for (const { key, project, at } of allStills(q.get("lang") === "bn" ? "bn" : "en")) {
    await ensureFonts(project.themeId);
    const { w, h } = DIMENSIONS[project.aspect];
    canvas.width = WIDTH[project.aspect];
    canvas.height = Math.round((canvas.width * h) / w);
    ctx.setTransform(canvas.width / w, 0, 0, canvas.width / w, 0, 0);
    ctx.imageSmoothingQuality = "high";
    renderFrame(ctx, project, getTheme(project.themeId), at, {});
    const body = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/webp", 0.8));
    await fetch(`/save?name=${encodeURIComponent(`${key}.webp`)}`, { method: "POST", body });
  }
}
main()
  .catch((e) => fetch("/log", { method: "POST", body: `FAILED ${e instanceof Error ? e.stack : e}` }))
  .finally(() => fetch("/done", { method: "POST" }));
