"use client";
import { ArrowRight, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { SAYINGS } from "@/lib/sayings";
import { starter } from "@/lib/studio/starter";
import { useCalm } from "@/lib/ui/calm";
import { rope } from "@/lib/ui/rope";
import { hang, push, useSway, type Swing } from "@/lib/ui/sway";
import { useTypist } from "@/lib/ui/typist";
import { buttonClass, cx } from "../ui/classes";
import { nth, Words } from "./Words";

/* The page itself is plain text and arrives at once. The video engine follows when it is needed. */
const Looks = lazy(() => import("./Looks").then((m) => ({ default: m.Looks })));
const PlayDemo = lazy(() => import("./Looks").then((m) => ({ default: m.PlayDemo })));
const Rail = lazy(() => import("./Looks").then((m) => ({ default: m.Rail })));
const Shapes = lazy(() => import("./Looks").then((m) => ({ default: m.Shapes })));
const Story = lazy(() => import("./Story").then((m) => ({ default: m.Story })));
const Scenes = lazy(() => import("./Looks").then((m) => ({ default: m.Scenes })));
const PARTS = { looks: Looks, play: PlayDemo, rail: Rail, shapes: Shapes, scenes: Scenes, story: Story };

/** Loads one live part of the page once it is close to the screen. Its room is kept from the start. */
export function Live({ part, className, children }: { part: keyof typeof PARTS; className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "1100px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  const Part = PARTS[part];
  return (
    <div ref={ref} className={className}>
      {near ? <Suspense fallback={children}><Part /></Suspense> : children}
    </div>
  );
}

/**
 * The film falls, is caught by the line, and the line gives way under its weight. The line is a real
 * string: draw the pointer across it and it sounds, without a sound. The film runs silently until
 * someone asks for the music.
 */
export function Film({ className }: { className: string }) {
  const { L, lang } = useLang();
  const calm = useCalm();
  const video = useRef<HTMLVideoElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const load = useRef<HTMLDivElement>(null);
  const sway = useSway<HTMLDivElement>({ length: 5, start: -1.6 });
  const [loud, setLoud] = useState(false);
  useEffect(() => {
    const v = video.current!;
    if (calm) return v.pause();
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) v.pause();
      else void v.play().catch(() => {});
    }, { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, [calm]);
  useEffect(() => {
    if (calm) return;
    let live = true;
    const string = rope(line.current!, (y) => {
      // Where the film is tied on, the line moves less than in the middle.
      const by = y * 0.42;
      load.current!.style.translate = `0 ${by.toFixed(2)}px`;
      room.current!.style.clipPath = `inset(${by.toFixed(2)}px -100vw -100vh)`;
    });
    const fall = load.current!.getAnimations()[0];
    if (fall && fall.playState !== "finished")
      fall.finished.then(() => {
        if (!live) return;
        string.pluck(430);
        push(11, sway.current);
      }, () => {});
    return () => {
      live = false;
      string.free();
    };
  }, [calm, sway]);
  const sound = () => {
    const v = video.current!;
    if (loud) v.muted = true;
    else {
      v.muted = false;
      v.currentTime = 0;
      void v.play();
    }
    setLoud(!loud);
  };
  return (
    <>
      <div ref={line} aria-hidden className="relative z-10 h-[6px]">
        <div className="h-full origin-left animate-[draw-line_.8s_var(--ease-soft)] bg-line-2" />
      </div>
      {/* The strings swing with the film, but nothing shows above the line they hang from. */}
      <div ref={room} className="[clip-path:inset(0_-100vw_-100vh)]">
        <div className={className}>
          <div ref={load} className="animate-[fall_.6s_cubic-bezier(.55,0,.9,.55)_.16s_both]">
            <div ref={sway} className="relative pt-10 sm:pt-14">
              {[12, 88].map((x) => <span key={x} aria-hidden className="absolute -top-8 h-28 w-[4px] bg-line-2" style={{ left: `${x}%` }} />)}
              <div className="relative overflow-hidden rounded-[4px_4px_26px_26px] shadow-2xl shadow-black/50">
                <video ref={video} className="block aspect-video w-full bg-lime" poster={`/media/chitro-${lang}-16x9.jpg`} src={`/media/chitro-${lang}-16x9.mp4`} muted loop playsInline preload="metadata" controls={loud || calm} aria-label={L("A 30-second film about Chitro. It has music and on-screen text, no speech.", "চিত্র নিয়ে ৩০ সেকেন্ডের ভিডিও। সুর ও লেখা আছে, কথা নেই।")} />
                <button type="button" onClick={sound} className={cx(buttonClass("ink"), "absolute top-0 right-5 h-11! rounded-[0_0_14px_14px]! max-sm:static max-sm:w-full max-sm:rounded-none!")}>
                  {loud ? <VolumeX size={18} aria-hidden /> : <Volume2 size={18} aria-hidden />}
                  {loud ? L("Sound off", "শব্দ বন্ধ") : L("Play with sound", "শব্দসহ দেখুন")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** Anything small that hangs and swings. */
export function Sway({ children, className, style, ...swing }: Swing & { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useSway<HTMLSpanElement>(swing);
  return <span ref={ref} className={className} style={style}>{children}</span>;
}

/**
 * One row of the great headline, hung up like a wind chime. English letters swing one by one. Bangla
 * hangs word by word, because its letters share one line and are never taken apart.
 */
export function Chimes({ text, lang, from = 0 }: { text: string; lang: "en" | "bn"; from?: number }) {
  const row = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const down = [...row.current!.querySelectorAll<HTMLElement>(".chime")].map((el, i) => hang(el, { length: lang === "bn" ? 1.5 : 0.8 + ((i * 7) % 10) / 45, light: lang === "bn" ? 0.45 : 1 }));
    return () => down.forEach((f) => f());
  }, [lang, text]);
  const list = text.split(" ");
  // The place of every letter in the whole row, counted before drawing.
  const starts = list.map((_, k) => from + list.slice(0, k).join("").length);
  return (
    <span className="block w-fit whitespace-nowrap">
      <span className="sr-only">{text}</span>
      <span ref={row} aria-hidden>
        {list.map((w, k) => (
          <span key={k}>
            {k ? " " : ""}
            <span className="inline-block whitespace-nowrap">{lang === "bn" ? <span className="chime" style={nth((from + k) * 3)}>{w}</span> : [...w].map((c, i) => <span key={i} className="chime" style={nth(starts[k] + i)}>{c}</span>)}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

/** The last thing on the page is the first thing in the app: a line to write on. */
export function Ask() {
  const { L, lang } = useLang();
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [seen, setSeen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const calm = useCalm();
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(form.current!);
    return () => io.disconnect();
  }, []);
  // The line shows what could be written on it, until someone writes.
  const { typed } = useTypist(SAYINGS[lang], seen && !busy && !text && !calm);
  const go = () => {
    const words = text.trim();
    if (words) void starter.give({ text: words, go: true, aspect: "9:16", language: /[\u0980-\u09FF]/.test(words) ? "bn" : "en" }).then(() => router.push("/studio?new=1"));
    else router.push("/app");
  };
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <label htmlFor="ask" data-in="hang" className="big block text-[clamp(46px,9vw,150px)]"><Words text={L("What will yours say?", "আপনারটা কী বলবে?")} /></label>
      <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-5">
        <input id="ask" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} autoComplete="off" onFocus={() => setBusy(true)} onBlur={() => setBusy(false)} placeholder={busy || !typed ? L("Write one sentence", "একটি বাক্য লিখুন") : typed} className="h-16 min-w-0 flex-1 basis-[320px] border-b-[5px] border-ink bg-transparent text-[clamp(24px,3vw,40px)] font-[620] text-ink outline-none placeholder:font-[430] placeholder:text-ink/50" />
        <button type="submit" className={cx(buttonClass("ink", "lg"), "h-16! px-8! text-[20px]!")}>{L("Make it move", "চালিয়ে দিন")} <ArrowRight size={22} aria-hidden /></button>
      </div>
      <p className="mt-6 text-[16px]" lang={lang}>{L("It opens as a finished video. No sign-up. ", "তৈরি ভিডিও হয়েই খুলবে। অ্যাকাউন্ট লাগে না। ")}<Link prefetch={false} href="/templates" className="font-[620] underline decoration-2 underline-offset-[5px]">{L("Or start from a template", "অথবা টেমপ্লেট দিয়ে শুরু করুন")}</Link></p>
    </form>
  );
}
