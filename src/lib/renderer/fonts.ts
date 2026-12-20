import { THEMES, getTheme } from "../themes/registry";
import type { FontSpec, ThemeConfig } from "../themes/types";
import { loadSolid, solid } from "./solid";

/**
 * Canvas text must not be drawn until the exact font files are in memory. `document.fonts.ready`
 * alone is not enough: a face used only on a canvas is never requested by the page, so it would
 * count as "ready" without being loaded. We request every face with real Latin and Bangla sample
 * text (each script is its own file) and then wait for `ready`.
 */
const LATIN_SAMPLE = "Aa Bb Gg Qq 0123 % $";
const BANGLA_SAMPLE = "আমি ক্ষ জ্ঞ ন্ত্র স্ত্রী র্ক ১২৩ ৳ ।";

/** 3D themes are prepared one at a time, with a pause in between, so a page full of them stays usable. */
let line: Promise<unknown> = Promise.resolve();
const breath = () => new Promise((ok) => setTimeout(ok, 0));
function warm(theme: ThemeConfig): Promise<unknown> {
  const mine = line.then(breath).then(() => solid()?.warm(theme)).catch((e) => console.warn(`3D for "${theme.id}" was not prepared ahead.`, e));
  line = mine;
  return mine;
}

let epoch = 0;
const loaded = new Map<string, Promise<void>>();
const ready = new Set<string>();

/** Goes up when new faces arrive, so cached text measurements are thrown away. */
export const fontEpoch = () => epoch;

function requestsFor(theme: ThemeConfig): [string, string][] {
  const specs: FontSpec[] = [theme.type.display, theme.type.body];
  return [
    ...specs.flatMap((s): [string, string][] => [
      [`${s.latinWeight} 48px "${s.latin}"`, LATIN_SAMPLE],
      [`${s.bengaliWeight} 48px "${s.bengali}"`, BANGLA_SAMPLE],
    ]),
    // Captions and small interface text share one highly legible pair in every theme.
    [`700 48px "Inter"`, LATIN_SAMPLE],
    [`700 48px "Hind Siliguri"`, BANGLA_SAMPLE],
  ];
}

export function fontsReady(themeId: string): boolean {
  return ready.has(themeId);
}

export function ensureFonts(themeId: string): Promise<void> {
  const known = loaded.get(themeId);
  if (known) return known;
  const job = (async () => {
    const results = await Promise.allSettled(requestsFor(getTheme(themeId)).map(([font, text]) => document.fonts.load(font, text)));
    await document.fonts.ready;
    if (getTheme(themeId).type.solid) {
      await loadSolid();
      await warm(getTheme(themeId));
    }
    epoch++;
    ready.add(themeId);
    if (results.some((r) => r.status === "rejected")) {
      loaded.delete(themeId);
      console.warn(`Some fonts for "${themeId}" did not load. System fonts are used instead.`);
    }
  })();
  loaded.set(themeId, job);
  return job;
}

export const ensureAllFonts = () => Promise.all(THEMES.map((t) => ensureFonts(t.id))).then(() => undefined);
