/**
 * Draws the ready-made pictures that previews show until they are drawn live, into `public/stills`.
 * Run it after changing a theme or a template: npm run stills
 */
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { root, studio } from "./lib/draw-page.mjs";

const outDir = path.join(root, "public/stills");
const page = await studio("stills", outDir);
try {
  await Promise.all(["en", "bn"].map((lang) => page.draw(lang, { lang })));
} finally {
  await page.close();
}
// Pictures of themes and templates that are gone.
const fresh = new Set(page.saved.map((f) => path.basename(f)));
for (const f of await readdir(outDir)) if (!fresh.has(f)) await rm(path.join(outDir, f));
console.log(`${fresh.size} pictures in public/stills`);
