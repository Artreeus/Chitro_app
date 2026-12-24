"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { ensureFonts } from "@/lib/renderer/fonts";
import { clamp, ease, lerp } from "@/lib/renderer/math";
import { renderFrame, sceneAt } from "@/lib/renderer/renderFrame";
import { DIMENSIONS, SceneSchema, blankProject, type Aspect, type VideoProject } from "@/lib/schema";
import { getTheme } from "@/lib/themes/registry";
import { useCalm } from "@/lib/ui/calm";
import { hang } from "@/lib/ui/sway";
import type { Lang } from "@/lib/words";
import { cx } from "../ui/classes";

/**
 * The three steps beside it, played by scrolling. A script is read out, its sentences become a real
 * video, and the video becomes three. Nothing here is a recording: the page turns the scroll
 * position into a time, and the studio's own engine draws that moment.
 */
const THEME = "comic-pop";
const PART = 3.2;
const LINES: Record<Lang, [string, string, string]> = {
  en: ["Can one cup of tea change a day?", "On Friday we poured 320.", "Tea first. Then the world."],
  bn: ["এক কাপ চা কি দিন বদলাতে পারে?", "শুক্রবারে বিক্রি হলো ৩২০ কাপ।", "আগে চা। তারপর দুনিয়া।"],
};
export function film(lang: Lang, aspect: Aspect): VideoProject {
  const bn = lang === "bn";
  const [ask, count, say] = LINES[lang];
  const scenes = [
    { layout: "question-hook", headline: ask, highlight: bn ? "এক কাপ" : "one cup", icon: "coffee", transition: "cut" },
    { layout: "bar-chart", headline: count.replace(/[.।]$/, ""), highlight: bn ? "৩২০" : "320", icon: "coffee", transition: "slide-up", bars: [{ label: bn ? "সোম" : "Mon", value: 90 }, { label: bn ? "বুধ" : "Wed", value: 180 }, { label: bn ? "শুক্র" : "Fri", value: 320 }] },
    { layout: "quote", headline: say, highlight: bn ? "দুনিয়া" : "world", icon: "globe", transition: "zoom-pop" },
  ].map((s, i) => SceneSchema.parse({ ...s, id: `story_${i + 1}`, start: i * PART, end: (i + 1) * PART }));
  return blankProject({
    id: `story-${lang}-${aspect}`, name: ask, language: lang, aspect, themeId: THEME, duration: PART * 3, scenes,
    options: { captions: false, captionStyle: "karaoke", particles: true, progressBar: false, waveform: false, handle: "", logoId: null, accent: null },
  });
}

const BARS = [18, 34, 62, 40, 78, 54, 92, 46, 70, 30, 84, 58, 38, 74, 50, 88, 42, 64, 28, 48, 80, 36, 66, 52, 90, 44, 60, 26];
const SHAPES = ["1:1", "9:16", "16:9"] as const;
/** How far `p` has come on the way from a to b. */
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** Falls a little too far and comes back, as things on strings do. */
const land = (x: number) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;

export function Story() {
  const { L, lang } = useLang();
  const calm = useCalm();
  const stage = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);
  const films = useMemo(() => SHAPES.map((a) => film(lang, a)), [lang]);
  const lines = LINES[lang].map((l) => l.split(" "));

  useEffect(() => {
    const el = stage.current!;
    const story = el.closest<HTMLElement>("[data-story]")!;
    const steps = [...story.querySelectorAll<HTMLElement>("ol > li")];
    const get = <E extends HTMLElement>(name: string) => [...el.querySelectorAll<E>(`[data-part="${name}"]`)];
    const [script] = get("script");
    const [fill] = get("fill");
    const [note] = get("note");
    const said = get("word");
    const frames = get("frame");
    const screens = get<HTMLCanvasElement>("screen");
    const strings = frames.map((f) => [...f.querySelectorAll<HTMLElement>("[data-part=string]")]);
    const names = get("name");
    const theme = getTheme(THEME);
    let W = 0;
    let H = 0;
    let shown = -1;
    let clock = 0;
    let drawn = "";
    let ready = false;
    let seen = false;
    let raf = 0;
    let before = 0;

    /** Where the page is, from 0 at the first step to 3 behind the last. */
    const where = () => {
      const r = story.getBoundingClientRect();
      const p = clamp((innerHeight * 0.56 - r.top) / r.height) * 3;
      return calm ? Math.min(2, Math.floor(p)) + 0.6 : p;
    };
    const place = (i: number, x: number, from: number, y: number, w: number, lift: number) => {
      const s = frames[i].style;
      s.width = `${w}px`;
      s.transform = `translate(${x}px, ${from + lift}px)`;
      for (const line of strings[i]) line.style.height = `${y - from + 6}px`;
      screens[i].style.marginTop = `${y - from}px`;
    };
    const draw = (p: number) => {
      fill.style.transform = `scaleX(${p / 3})`;
      steps.forEach((li, i) => li.style.setProperty("--p", String(clamp(p - i))));

      // One: the words light up as they are spoken. Then the line reels the script in.
      const now = Math.floor(part(p, 0.04, 0.86) * (said.length + 0.99)) - 1;
      said.forEach((w, i) => (w.dataset.s = i === now && p < 0.9 ? "now" : i <= now ? "past" : ""));
      const gone = ease.inCubic(part(p, 0.88, 1.08));
      script.style.transform = `translateY(${-gone * (H + 60)}px)`;
      script.style.visibility = gone === 1 ? "hidden" : "";

      // Two: the video comes down on its strings. Three: it moves over and makes room for two more.
      const side = Math.max(200, Math.min(W * 0.84, H - 170));
      const go = ease.inOutCubic(part(p, 1.94, 2.24));
      const tall = Math.min((H - 150) * 0.5625, W * 0.47);
      const right = W - tall - 30;
      const top = 58;
      const second = top + (right * 9) / 16 + 54;
      const room = H - second - 44;
      const small = Math.min(right, room);
      const down = land(part(p, 0.98, 1.24));
      place(0, lerp((W - side) / 2, W - right + (right - small) / 2, go), lerp(0, second - 54, go), lerp(64, second, go), lerp(side, small, go), (down - 1) * (H + 80));
      place(1, 0, 0, 84, tall, (land(part(p, 2.04, 2.36)) - 1) * (H + 80));
      place(2, W - right, 0, top, right, (land(part(p, 2.12, 2.44)) - 1) * (H + 80));
      names.forEach((n) => (n.style.opacity = String(part(p, 2.3, 2.5))));
      note.style.opacity = String(Math.min(part(p, 1.16, 1.26), 1 - part(p, 1.9, 1.98)));
      note.style.top = `${64 + side + 18}px`;

      const length = films[0].duration;
      const t = (0.35 + part(p, 1.12, 1.92) * (length - 0.6) + clock) % length;
      setScene(sceneAt(films[0].scenes, t));
      if (!ready || p < 0.9) return;
      const key = `${t.toFixed(3)}|${W}|${H}|${p < 1.98}`;
      if (key === drawn) return;
      drawn = key;
      const px = Math.min(2, devicePixelRatio || 1);
      screens.forEach((c, i) => {
        if (i && p < 1.98) return;
        const { w, h } = DIMENSIONS[films[i].aspect];
        const wide = Math.min(w, Math.round([side, tall, right][i] * px));
        if (c.width !== wide) {
          c.width = wide;
          c.height = Math.round((wide * h) / w);
        }
        const ctx = c.getContext("2d")!;
        ctx.setTransform(wide / w, 0, 0, wide / w, 0, 0);
        renderFrame(ctx, films[i], theme, t);
      });
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
      before = now;
      const p = where();
      // Wheels move in steps. The story follows them smoothly.
      shown = shown < 0 || calm ? p : shown + (p - shown) * (1 - Math.exp(-dt * 11));
      if (Math.abs(p - shown) < 0.0006) shown = p;
      // Once there are three, they play on their own. On the way back they wind up again.
      if (!calm) clock = shown > 2.2 ? clock + dt : clock * Math.exp(-dt * 7);
      draw(shown);
      raf = seen ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (raf || !seen || !W) return;
      before = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const ro = new ResizeObserver(() => {
      W = el.clientWidth;
      H = el.clientHeight;
      wake();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      wake();
    }, { rootMargin: "80px" });
    io.observe(el);
    let live = true;
    void ensureFonts(THEME).then(() => {
      if (live) ready = true;
    });
    const down = get("swing").map((s, i) => hang(s, { length: 3 + i }));
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      down.forEach((f) => f());
    };
  }, [calm, films]);

  const notes = [L("A question opens the video", "প্রশ্ন দিয়ে ভিডিও শুরু"), L("A number becomes a chart", "সংখ্যা হয়ে যায় চার্ট"), L("A quote gets its own stage", "উক্তি পায় নিজের মঞ্চ")];
  const uses = [L("Feeds", "ফিড"), "Reels, Shorts, TikTok", "YouTube"];
  return (
    <div ref={stage} aria-hidden className="relative h-full">
      <div className="absolute inset-x-0 top-0 z-10 h-[6px] bg-line-2">
        <div data-part="fill" className="h-full origin-left bg-lime" style={{ transform: "scaleX(0)" }} />
      </div>
      <div className="absolute inset-0 [clip-path:inset(0_-60px_-40px)]">
        <div data-part="script" className="absolute inset-0 flex flex-col pb-[7%]">
          <div className="flex h-[27%] items-start gap-[1.1%]">
            {BARS.map((h, i) => <span key={i} className="flex-1 origin-top animate-[voice_1.1s_ease-in-out_infinite_alternate] rounded-b-full bg-lime" style={{ height: `${h}%`, animationDelay: `${-(i * 0.37) % 1.1}s` }} />)}
          </div>
          <div className="big mt-auto space-y-[.42em] text-[clamp(38px,4.5vw,76px)] [word-spacing:.05em]">
            {lines.map((line, k) => (
              <p key={k}>
                {line.map((w, i) => (
                  <span key={i}>{i ? " " : ""}<span data-part="word" className="-mx-[.09em] inline-block rounded-[3px_3px_.18em_.18em] px-[.09em] text-line-2 transition-colors duration-200 data-[s=now]:bg-lime data-[s=now]:text-ink data-[s=past]:text-fog">{w}</span></span>
                ))}
              </p>
            ))}
          </div>
        </div>
        {SHAPES.map((a, i) => (
          <div key={a} data-part="frame" className={cx("absolute top-0 left-0", !i && "z-[1]")} style={{ transform: "translateY(-200%)" }}>
            <div data-part="swing" className="relative">
              {[14, 86].map((x) => <span key={x} data-part="string" className="absolute top-0 w-[3px] bg-line-2" style={{ left: `${x}%` }} />)}
              <canvas data-part="screen" className="relative block w-full rounded-[3px_3px_18px_18px]" style={{ aspectRatio: `${DIMENSIONS[a].w} / ${DIMENSIONS[a].h}`, background: getTheme(THEME).background.stops[0].color }} />
              <p data-part="name" className="mt-2 text-center text-[15px] whitespace-nowrap text-mist opacity-0">{uses[i]}</p>
            </div>
          </div>
        ))}
        <p data-part="note" className="absolute inset-x-0 text-center opacity-0">
          <span key={scene} className="hang animate-[hang-in_.6s_var(--spring)] text-[19px] font-[620]">{notes[scene]}</span>
        </p>
      </div>
    </div>
  );
}
