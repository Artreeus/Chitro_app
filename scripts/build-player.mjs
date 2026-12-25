/**
 * Bundles the interactive player into plain script files that the studio puts inside exported pages.
 * `flat.js` is the normal one. `solid.js` also carries three.js, for videos with a 3D theme.
 * Runs by itself before `npm run dev` and `npm run build`.
 */
import { build } from "esbuild";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);

/** Lucide has some 1,700 icons. Only those the painters can name go in; a project brings its own. */
async function iconModule() {
  const { icons } = await import("lucide");
  const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const byName = new Map(Object.entries(icons).map(([name, node]) => [flat(name), node]));
  const files = (await Promise.all(["src/lib/renderer", "src/lib/themes"].map(async (d) => (await readdir(at(d))).filter((f) => f.endsWith(".ts")).map((f) => at(d, f))))).flat();
  const used = {};
  for (const file of [...files, at("src/lib/iconWords.ts")])
    for (const [, word] of (await readFile(file, "utf8")).matchAll(/"([a-z][a-z0-9-]+)"/g)) if (byName.has(flat(word))) used[flat(word)] = byName.get(flat(word));
  return `export const icons = ${JSON.stringify(used)};`;
}

const virtual = (withSolid) => ({
  name: "chitro-player",
  setup(b) {
    b.onResolve({ filter: /^lucide$/ }, () => ({ path: "lucide", namespace: "icons" }));
    b.onLoad({ filter: /.*/, namespace: "icons" }, async () => ({ contents: await iconModule(), loader: "js" }));
    if (withSolid) return;
    b.onResolve({ filter: /^\.\/engine$/ }, () => ({ path: "engine", namespace: "none" }));
    b.onLoad({ filter: /.*/, namespace: "none" }, () => ({ contents: "export class SolidEngine { alive = false }", loader: "js" }));
  },
});

await Promise.all(
  [["flat", false], ["solid", true]].map(([name, withSolid]) =>
    build({
      entryPoints: [at("src/lib/play/page.ts")],
      outfile: at("public/player", `${name}.js`),
      bundle: true,
      minify: true,
      format: "iife",
      target: "es2022",
      // The script is written into a page, so it must never contain a closing script tag.
      supported: { "inline-script": false },
      charset: "utf8",
      legalComments: "none",
      tsconfig: at("tsconfig.json"),
      plugins: [virtual(withSolid)],
      logLevel: "warning",
    }),
  ),
);
const sizes = await Promise.all(["flat", "solid"].map(async (n) => `${n} ${Math.round((await stat(at("public/player", `${n}.js`))).size / 1024)} KB`));
console.log(`Interactive player built: ${sizes.join(", ")}`);
