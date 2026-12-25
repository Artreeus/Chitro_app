/**
 * Renders the film about Chitro (`film/`) into `public/media`, with the Chrome or Edge that is
 * already on this computer. Nothing is downloaded.
 *   npm run film                       all four videos and their cover pictures
 *   npm run film -- en-16x9            one of them
 *   npm run film -- covers             only the pictures for shared links, in public/og
 *   npm run film -- en-16x9 --stills=1,5.5 --out=folder
 *   npm run film -- --site=chitro.example   writes that address on the last frame
 */
import { spawnSync } from "node:child_process";
import { rename, rm } from "node:fs/promises";
import path from "node:path";
import { root, studio } from "./lib/draw-page.mjs";

const args = process.argv.slice(2);
const flag = (n) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? "";
const all = ["en-16x9", "bn-16x9", "en-9x16", "bn-9x16"];
const covers = args.includes("covers");
const wanted = covers ? ["en-cover", "bn-cover"] : args.filter((a) => all.includes(a));
const stills = flag("stills");
const outDir = path.resolve(root, flag("out") || (covers ? "public/og" : "public/media"));

const page = await studio("main", outDir);
const film = (which) => {
  const [lang, shape] = which.split("-");
  return page.draw(which, { lang, shape, stills, site: flag("site") });
};

try {
  // Two at a time keeps the computer usable.
  const queue = [...(wanted.length ? wanted : all)];
  const work2 = async () => {
    while (queue.length) await film(queue.shift());
  };
  await Promise.all([work2(), work2()]);
} finally {
  await page.close();
}

// With ffmpeg installed the files get about four times smaller at the same visible quality.
const has = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
for (const file of page.saved.filter((f) => f.endsWith(".mp4"))) {
  const cover = file.replace(/\.mp4$/, ".jpg");
  if (!has) {
    console.log(`${path.basename(file)} is ready. Install ffmpeg to make it smaller and to get its cover picture.`);
    continue;
  }
  const small = file.replace(/\.mp4$/, ".small.mp4");
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-i", file, "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-15:TP=-1.5:LRA=9", "-ar", "48000", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", small], { stdio: "inherit" });
  if (r.status === 0) {
    await rm(file);
    await rename(small, file);
  }
  spawnSync("ffmpeg", ["-y", "-v", "error", "-ss", "6.6", "-i", file, "-frames:v", "1", "-q:v", "3", cover], { stdio: "inherit" });
}
console.log(page.saved.map((f) => path.relative(root, f)).join("\n"));
