"use client";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { sentenceClip } from "@/lib/demos";
import { useSettled } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import type { LayoutKind } from "@/lib/schema";
import { HUNG, hungClip, playedClip } from "@/lib/stills";
import { coverTime, getTemplate, type Template } from "@/lib/templates";
import { getTheme } from "@/lib/themes/registry";
import { watch } from "@/lib/ui/arrive";
import { useCalm } from "@/lib/ui/calm";
import { useDragScroll, useSway } from "@/lib/ui/sway";
import { LiveCanvas } from "../player/LiveCanvas";
import { PlayFrame } from "../player/PlayFrame";
import { cx } from "../ui/classes";
import { nth, Words } from "./Words";

const SHOWN = ["kinetic-poster", "balloon-party", "rickshaw-art", "molten-chrome", "game-world", "deep-sea", "neo-brutalist", "toy-studio", "paper-village", "midnight-horizon", "clay-alpona", "swiss-modern"];
const SAY = { en: "Our little shop turns five today!", bn: "আজ আমাদের দোকানের পাঁচ বছর!" };

/** One sentence, any look. The whole band takes on the colours of the look you are on. */
export function Looks() {
  const { L, lang } = useLang();
  const [i, setI] = useState(0);
  const [going, setGoing] = useState(true);
  const [text, setText] = useState("");
  const say = useSettled(text.trim(), 280) || SAY[lang];
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  useEffect(() => watch(box.current!), []);
  const theme = getTheme(SHOWN[i]);
  const project = useMemo(() => sentenceClip(say, theme, "16:9"), [say, theme]);
  const tall = useMemo(() => sentenceClip(say, theme, "9:16"), [say, theme]);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!going || !seen || calm) return;
    const t = setTimeout(() => setI((n) => (n + 1) % SHOWN.length), 3600);
    return () => clearTimeout(t);
  }, [going, seen, calm, i]);

  const bg = theme.background.stops[0].color;
  // The colour before this one stays until the new one has come all the way down.
  const [under, setUnder] = useState(bg);
  // The words on the band have to be readable on any of these colours.
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(bg.slice(k, k + 2), 16));
  const dark = r * 0.299 + g * 0.587 + b * 0.114 < 140;
  const ink = dark ? "#ffffff" : "#0b1512";
  return (
    <div ref={box} className="band relative isolate transition-colors duration-500" style={{ background: under, color: ink }}>
      <div key={theme.id} aria-hidden className="curtain absolute inset-0 -z-10" style={{ background: bg }} onAnimationEnd={() => setUnder(bg)} />
      <div aria-hidden className="h-[8px]" style={{ background: ink }} />
      <div className="mx-auto max-w-[1480px] px-4 pt-12 pb-16 sm:px-6 lg:px-9 lg:pt-16 lg:pb-24">
        <h2 data-in="hang" className="big text-[clamp(44px,8vw,128px)]"><Words text={L("One sentence in twelve looks", "এক বাক্য, বারোটি লুকে")} /></h2>
        <label className="mt-6 block max-w-[760px]">
          <span className="text-[16px]">{L("Change the words. They move as you type.", "কথাটা বদলে দেখুন। লিখতে লিখতেই চলবে।")}</span>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} autoComplete="off" placeholder={SAY[lang]} className="mt-1 block h-14 w-full border-b-[4px] bg-transparent text-[clamp(22px,2.6vw,34px)] font-[620] outline-none placeholder:text-current placeholder:opacity-55" style={{ borderColor: ink }} />
        </label>
        <div className="mt-10 grid items-start gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,250px)] lg:grid-cols-[minmax(0,1fr)_330px]">
          <div data-in="hinge" style={{ "--open": "42deg" } as CSSProperties}><LiveCanvas project={project} label={L(`“${say}” in the ${theme.name.en} theme`, `${theme.name.bn} থিমে “${say}”`)} className="block w-full rounded-[3px_3px_24px_24px] shadow-2xl shadow-black/30" /></div>
          <div data-in="hinge" style={{ ...nth(1), "--open": "52deg" } as CSSProperties} className="max-md:hidden"><LiveCanvas project={tall} label="" className="block w-full rounded-[3px_3px_24px_24px] shadow-2xl shadow-black/30" /></div>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setGoing(!going)} aria-label={going ? L("Stop changing by itself", "নিজে থেকে বদলানো থামান") : L("Change by itself", "নিজে থেকে বদলাক")} className="grid h-10 w-10 cursor-pointer place-items-center">
            {going ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
          </button>
          {SHOWN.map((id, n) => (
            <button key={id} type="button" aria-pressed={n === i} onClick={() => { setI(n); setGoing(false); }} className={cx("h-10 cursor-pointer rounded-[3px_3px_13px_13px] px-3.5 text-[15px] font-[600] transition-opacity", n === i ? "" : "opacity-75 hover:opacity-100")} style={n === i ? { background: ink, color: bg } : undefined}>
              {getTheme(id).name[lang]}
            </button>
          ))}
          <Link prefetch={false} href="/themes" className="ml-1 px-2 text-[16px] font-[620] underline decoration-2 underline-offset-[5px]">{L("See all 54", "সব ৫৪টি দেখুন")}</Link>
        </div>
      </div>
    </div>
  );
}

/** A real interactive video, playing in the page. */
export function PlayDemo() {
  const { lang } = useLang();
  const project = useMemo(() => playedClip("story-path", lang), [lang]);
  const [played, setPlayed] = useState(false);
  return (
    <div className="knock h-full" data-played={played || undefined} onPointerDown={() => setPlayed(true)} onKeyDown={() => setPlayed(true)}>
      <PlayFrame project={project} still={`play-story-path-${lang}`} className="w-full overflow-hidden rounded-[3px_3px_26px_26px]" />
    </div>
  );
}

export function Rail() {
  const row = useDragScroll<HTMLDivElement>({ drift: 0.55 });
  useEffect(() => watch(row.current!), [row]);
  return (
    <div ref={row} className="rail cursor-grab overflow-x-auto overflow-y-hidden pb-16 active:cursor-grabbing">
      <div className="flex w-max items-start gap-8 px-4 sm:px-6 lg:px-9">
        {HUNG.map((h, i) => <Hanging key={h.id} {...h} i={i} template={getTemplate(h.id)!} />)}
      </div>
    </div>
  );
}
function Hanging({ template, w, drop, i }: { template: Template; w: number; drop: number; i: number }) {
  const { lang } = useLang();
  const [over, setOver] = useState(false);
  const sway = useSway<HTMLAnchorElement>({ length: 1 + drop / 50, start: (w % 7) - 3 });
  const project = useMemo(() => hungClip(template.id, lang), [template, lang]);
  return (
    <Link ref={sway} prefetch={false} draggable={false} href={`/templates?open=${template.id}`} onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} data-in="lower" className="relative block shrink-0 select-none" style={{ ...nth(i % 6), width: w, paddingTop: drop }}>
      {[16, 84].map((x) => <span key={x} aria-hidden className="absolute top-0 w-[3px] bg-line-2" style={{ left: `${x}%`, height: drop + 4 }} />)}
      <LiveCanvas project={project} poster={coverTime(template, lang)} still={`rail-${template.id}-${lang}`} label="" active={over} className="pointer-events-none block w-full rounded-[3px_3px_18px_18px]" />
      <span className="mt-3 block text-center text-[17px] font-[600]">{template[lang].name}</span>
    </Link>
  );
}

const LAYOUTS: LayoutKind[] = ["hero-title", "chat-bubble", "search-bar", "social-post", "notifications", "quote"];
/** The same words, taking one shape after another. */
export function Scenes() {
  const { lang, L } = useLang();
  const [i, setI] = useState(0);
  const calm = useCalm();
  useEffect(() => {
    if (calm) return;
    const t = setInterval(() => setI((n) => (n + 1) % LAYOUTS.length), 2600);
    return () => clearInterval(t);
  }, [calm]);
  const say = L("Tea first. Then the world.", "আগে চা। তারপর দুনিয়া।");
  const project = useMemo(() => sentenceClip(say, getTheme("creator-pop"), "1:1", LAYOUTS[i]), [say, i]);
  return <LiveCanvas project={project} label="" className="block w-full" key={lang} />;
}
/** One video in the three shapes that the networks want. */
export function Shapes() {
  const { L } = useLang();
  const say = L("Post it everywhere", "সবখানে পোস্ট করুন");
  const all = useMemo(() => (["9:16", "1:1", "16:9"] as const).map((a) => sentenceClip(say, getTheme("kinetic-poster"), a)), [say]);
  return (
    <div className="grid h-full content-center justify-center gap-[4%] [grid-template-columns:39.5%_42.5%]">
      {/* Widths chosen so that the tall one ends exactly level with the two beside it. */}
      <LiveCanvas project={all[0]} label="" className="row-span-2 block w-full rounded-[2px_2px_14px_14px]" />
      {[all[2], all[1]].map((p) => <LiveCanvas key={p.aspect} project={p} label="" className="block w-full rounded-[2px_2px_14px_14px]" />)}
    </div>
  );
}
