import { musicLoop } from "../audio/music";
import { buildMix } from "../audio/mix";
import type { PageData } from "../play/page";
import { iconExists, resolveIcon } from "../renderer/icons";
import type { VideoProject } from "../schema";
import { getImage, imageIdsOf } from "../storage/db";
import { getTheme } from "../themes/registry";
import { encodeAudio, toWav } from "./audio";

/** Voice and effects in one track, music in another, because the music goes on while the story waits. */
export async function soundFor(p: VideoProject): Promise<{ voice: AudioBuffer | null; music: AudioBuffer | null; volume: number }> {
  const quiet = !p.audioId && !(p.mix.sfx && p.mix.sfxVolume > 0);
  const [voice, music] = await Promise.all([quiet ? null : buildMix({ ...p, mix: { ...p.mix, music: "none" } }), p.mix.music === "none" || !p.mix.musicVolume ? null : musicLoop(p.mix.music)]);
  return { voice, music, volume: Math.min(1, p.mix.musicVolume * 1.7) };
}
/** The same sound as files in memory, for playing inside the studio. */
export async function soundUrls(p: VideoProject): Promise<{ voice: string | null; music: string | null; volume: number; free: () => void }> {
  const s = await soundFor(p);
  const urls = [s.voice, s.music].map((b) => b && URL.createObjectURL(toWav(b)));
  return { voice: urls[0], music: urls[1], volume: s.volume, free: () => urls.forEach((u) => u && URL.revokeObjectURL(u)) };
}

const dataUrl = (blob: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => no(r.error);
    r.readAsDataURL(blob);
  });

/** Does a CSS unicode-range hold any of these characters? No range means it holds all. */
export function rangeHas(range: string, codes: number[]): boolean {
  if (!range.trim()) return true;
  const spans = range.split(",").map((r) => {
    const m = /U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/i.exec(r.trim());
    if (!m) return [1, 0];
    return [parseInt(m[1].replace(/\?/g, "0"), 16), parseInt(m[2] ?? m[1].replace(/\?/g, "F"), 16)];
  });
  return codes.some((c) => spans.some(([a, b]) => c >= a && c <= b));
}

/** The exact font files this video needs, written into the page. */
async function fontCss(p: VideoProject): Promise<string> {
  const { display, body } = getTheme(p.themeId).type;
  const want = new Set([display, body].flatMap((s) => [`${s.latin}|${s.latinWeight}`, `${s.bengali}|${s.bengaliWeight}`]).concat("Inter|700", "Hind Siliguri|700").map((x) => x.toLowerCase()));
  const text = JSON.stringify([p.scenes, p.words, p.options.handle, p.name]) + "Aa0%$" + (p.language === "bn" ? "অক৳০" : "");
  const codes = [...new Set([...text].map((c) => c.codePointAt(0)!))];
  const faces: CSSFontFaceRule[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const r of rules) if (r instanceof CSSFontFaceRule) faces.push(r);
  }
  const seen = new Set<string>();
  const out = await Promise.all(
    faces.map(async (f) => {
      const s = f.style;
      const family = s.getPropertyValue("font-family").replace(/["']/g, "");
      const weight = s.getPropertyValue("font-weight") || "400";
      const range = s.getPropertyValue("unicode-range");
      const src = /url\(["']?([^"')]+\.woff2[^"')]*)["']?\)/.exec(s.getPropertyValue("src"))?.[1];
      const key = `${family}|${weight}|${range}`;
      if (!src || seen.has(key) || /italic/.test(s.getPropertyValue("font-style")) || !want.has(`${family}|${weight}`.toLowerCase()) || !rangeHas(range, codes)) return "";
      seen.add(key);
      const url = new URL(src, f.parentStyleSheet?.href ?? location.href);
      const blob = await fetch(url).then((r) => r.blob());
      return `@font-face{font-family:"${family}";font-weight:${weight};src:url(${await dataUrl(new Blob([blob], { type: "font/woff2" }))}) format("woff2");${range ? `unicode-range:${range}` : ""}}`;
    }),
  );
  return out.filter(Boolean).join("\n");
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * The whole interactive video as one web page: player, fonts, pictures and sound included. It needs
 * no server and no internet. Open it, send it, or put it on any free web host.
 */
export async function exportPage(p: VideoProject): Promise<Blob> {
  const theme = getTheme(p.themeId);
  const [player, css, sound, images] = await Promise.all([
    fetch(`/player/${theme.type.solid ? "solid" : "flat"}.js`).then((r) => {
      if (!r.ok) throw new Error("The interactive player is missing. Run `npm run build` once, then try again.");
      return r.text();
    }),
    fontCss(p),
    soundFor(p).then(async (s) => {
      const [voice, music] = await Promise.all([s.voice, s.music].map(async (b) => b && dataUrl(await encodeAudio(b))));
      return { voice, music, volume: s.volume };
    }),
    Promise.all(imageIdsOf(p).map(async (id) => [id, await getImage(id)] as const)),
  ]);
  const names = [...new Set(p.scenes.flatMap((s) => [s.icon, ...s.itemIcons]))].filter((n) => n && iconExists(n));
  const data: PageData = {
    // What Whisper heard and the loudness curve only matter in the studio.
    project: { ...p, heard: [], envelope: p.options.waveform ? p.envelope : [], script: "", timedFor: "", heardFor: "", audioId: p.audioId ? "voice" : null },
    images: Object.fromEntries(await Promise.all(images.filter(([, row]) => row).map(async ([id, row]) => [id, await dataUrl(row!.blob)] as const))),
    voice: sound.voice,
    music: sound.music,
    musicVolume: sound.volume,
    icons: Object.fromEntries(names.map((n) => [n, resolveIcon(n)])),
  };
  const bg = theme.background.stops[0].color;
  // "<" is written as an escape, so no text in the project can end the data block early.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return new Blob(
    [
      `<!doctype html>
<html lang="${p.language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${bg}">
<meta name="generator" content="Chitro">
<title>${escapeHtml(p.name || "Chitro")}</title>
<style>
html,body{margin:0;height:100%;background:${bg};overflow:hidden}
#chitro{position:fixed;inset:0}
#chitro-wait{position:fixed;inset:0;display:grid;place-items:center}
#chitro-wait i{width:64px;height:7px;border-radius:9px;background:${theme.palette.accent};animation:w 1s infinite alternate}
@keyframes w{to{transform:scaleX(.3)}}
${css}
</style>
</head>
<body>
<div id="chitro"></div><div id="chitro-wait"><i></i></div>
<noscript>${p.language === "bn" ? "ভিডিওটি চালাতে জাভাস্ক্রিপ্ট চালু করুন।" : "Please turn on JavaScript to play this video."}</noscript>
<script type="application/json" id="chitro-data">${json}</script>
<script>`,
      player,
      `</script>
</body>
</html>`,
    ],
    { type: "text/html" },
  );
}
