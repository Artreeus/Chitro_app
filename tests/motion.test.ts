import { readFileSync, readdirSync } from "node:fs";
import { createElement, type FC, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Guide } from "@/components/site/Guide";
import { KeyGuide } from "@/components/site/KeyGuide";
import { Landing } from "@/components/site/Landing";
import { film } from "@/components/site/Story";
import { LangProvider } from "@/lib/i18n";
import { ASPECTS } from "@/lib/schema";
import type { Lang } from "@/lib/words";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {} }), usePathname: () => "/" }));

const css = readFileSync("src/app/globals.css", "utf8");
const page = (Part: (p: { lang: Lang }) => ReactNode, lang: Lang) => renderToStaticMarkup(createElement(LangProvider as FC<{ fixed: Lang }>, { fixed: lang }, createElement(Part, { lang })));
const read = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const pieces = (html: string, name: string) => [...html.matchAll(new RegExp(`class="${name}[^"]*"[^>]*>([^<]*)<`, "g"))].map((m) => m[1]);

describe("the moving pages", () => {
  const all = (["en", "bn"] as const).flatMap((lang) => [Landing, Guide, KeyGuide].map((Part) => ({ lang, html: page(Part, lang) })));

  it("are complete before any script runs", () => {
    // Things are held back only in the browser, and only below the window. A page without scripts, or a search engine, sees everything.
    for (const { html } of all) {
      expect(html).not.toContain("data-wait");
      expect(html).not.toMatch(/class="[^"]*\bopacity-0\b/);
    }
    const [en, bn] = [page(Landing, "en"), page(Landing, "bn")].map(read);
    for (const line of ["Write a line.", "Get a video.", "From your mouth to a finished video", "This video is waiting for you", "Free, because your computer does the work", "What will yours say?"]) expect(en).toContain(line);
    for (const line of ["এক লাইন লিখুন।", "মুখের কথা থেকে তৈরি ভিডিও", "যা জানতে চাইবেন", "আপনারটা কী বলবে?"]) expect(bn).toContain(line);
  });

  it("never take a Bangla word apart to move it", () => {
    for (const { html } of all) for (const w of [...pieces(html, "hang"), ...pieces(html, "chime")]) {
      if (!/[\u0980-\u09FF]/.test(w)) continue;
      // A piece that is a whole word does not begin with a sign that belongs to a letter before it, or end in a hasanta.
      expect(w).not.toMatch(/^[\u0981-\u0983\u09BC\u09BE-\u09CD\u09D7]|\u09CD$/);
    }
    expect(pieces(page(Landing, "bn"), "chime")).toEqual(["এক", "লাইন", "লিখুন।", "ভিডিও", "পেয়ে", "যান।"]);
    expect(pieces(page(Landing, "en"), "chime").join("")).toBe("Writealine.Getavideo.");
  });

  it("know every entrance that they ask for", () => {
    const files = ["src/components/site", "src/components/shell", "src/components/pages"].flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".tsx")).map((f) => readFileSync(`${d}/${f}`, "utf8")));
    const used = new Set(files.flatMap((s) => [...s.matchAll(/data-in="([a-z]+)"/g)].map((m) => m[1])));
    expect(used.size).toBeGreaterThan(5);
    for (const name of used) {
      expect(css, name).toContain(`[data-in="${name}"][data-wait]`);
      expect(css, name).toContain(`[data-in="${name}"][data-now]`);
    }
    for (const [, name] of files.join("").matchAll(/animate-\[([a-z-]+)_/g)) expect(css).toContain(`@keyframes ${name} {`);
  });

  it("stand still for those who ask for it", () => {
    for (const rule of ["html[data-calm] :is(*, *::before, *::after) {", "@media (prefers-reduced-motion: reduce) {"]) {
      const block = css.slice(css.indexOf(rule), css.indexOf(rule) + 420);
      for (const line of ["animation-duration: 0.01ms !important", "animation-iteration-count: 1 !important", "transition-duration: 0.01ms !important"]) expect(block).toContain(line);
    }
    // One place decides. Whoever moves by itself and asks the device directly would miss the button.
    for (const f of ["src/components/site/Islands.tsx", "src/components/site/Looks.tsx", "src/components/site/Story.tsx", "src/components/player/LiveCanvas.tsx", "src/lib/ui/sway.ts"]) expect(readFileSync(f, "utf8"), f).not.toContain("prefers-reduced-motion");
  });

  it("tell the same story in both languages and all shapes", () => {
    for (const lang of ["en", "bn"] as const) for (const a of ASPECTS) {
      const p = film(lang, a);
      expect(p.scenes.map((s) => s.layout)).toEqual(["question-hook", "bar-chart", "quote"]);
      for (const s of p.scenes) expect(s.headline).toContain(s.highlight);
      expect(p.scenes.at(-1)!.end).toBeCloseTo(p.duration);
    }
  });
});
