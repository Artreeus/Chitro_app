import { AudioBufferSource, BufferTarget, CanvasSource, Mp4OutputFormat, Output } from "mediabunny";
import { ensureFonts } from "@/lib/renderer/fonts";
import { COVER, cover } from "./cover";
import { FILM_THEMES, FPS, LENGTH, SIGN_FONTS, draw, type Film } from "./film";
import { score } from "./score";
import "../src/app/fonts.css";

/** Runs in a browser that `scripts/make-film.mjs` opens, and sends the result back to it. */
const q = new URLSearchParams(location.search);
const send = (name: string, body: Blob | string) => fetch(`/save?name=${encodeURIComponent(name)}`, { method: "POST", body });
const log = (s: string) => fetch("/log", { method: "POST", body: s });

async function main(): Promise<void> {
  const tall = q.get("shape") === "9x16";
  const f: Film = { W: tall ? 1080 : 1920, H: tall ? 1920 : 1080, lang: q.get("lang") === "bn" ? "bn" : "en", site: q.get("site") ?? "" };
  const name = `chitro-${f.lang}-${tall ? "9x16" : "16x9"}`;
  await Promise.all([
    ...FILM_THEMES.map((t) => ensureFonts(t)),
    ...[450, 700, 800].flatMap((w) => ["Aa 0", "আমি ক্ষ চিত্র ৳০"].map((s) => document.fonts.load(`${w} 100px "Anek Bangla Variable"`, s))),
    ...SIGN_FONTS.map(([font, text]) => document.fonts.load(font, text)),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = f.W;
  canvas.height = f.H;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  ctx.imageSmoothingQuality = "high";
  const paint = (t: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    draw(ctx, f, t);
  };

  if (q.get("shape") === "cover") {
    canvas.width = COVER.W;
    canvas.height = COVER.H;
    cover(ctx, f);
    await send(`${f.lang}.jpg`, await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.9)));
    return;
  }

  const stills = q.get("stills");
  if (stills) {
    for (const t of stills.split(",").map(Number)) {
      paint(t);
      await send(`${name}-${t.toFixed(2)}.jpg`, await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.92)));
    }
    return;
  }

  const target = new BufferTarget();
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  const video = new CanvasSource(canvas, { codec: "avc", bitrate: 16_000_000, keyFrameInterval: 1, latencyMode: "quality" });
  const audio = new AudioBufferSource({ codec: "aac", bitrate: 192_000 });
  out.addVideoTrack(video, { frameRate: FPS });
  out.addAudioTrack(audio);
  await out.start();
  const sound = score(f.lang).then((b) => audio.add(b)).then(() => audio.close());
  for (let i = 0; i < LENGTH * FPS; i++) {
    paint(i / FPS);
    await video.add(i / FPS, 1 / FPS);
    if (i % 150 === 0) void log(`${name} ${Math.round((i / (LENGTH * FPS)) * 100)}%`);
  }
  video.close();
  await sound;
  await out.finalize();
  await send(`${name}.mp4`, new Blob([target.buffer!], { type: "video/mp4" }));
}
main()
  .catch((e) => log(`FAILED ${e instanceof Error ? e.stack : e}`))
  .finally(() => fetch("/done", { method: "POST" }));
