"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Footprints, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { create } from "zustand";
import { useLang } from "@/lib/i18n";
import { useProjects } from "@/lib/hooks";
import { at as page } from "@/lib/site";
import type { Lang } from "@/lib/words";
import { Button, IconButton, cx } from "../ui";

/**
 * A walk through the real app: it opens the real pages, points at the real controls, and leaves
 * them working, so everything can be tried on the spot.
 */
interface Stop {
  /** Where this stop lives, and how to get there if that takes more than the path. */
  path: string;
  href?: (lang: Lang) => string;
  /** The first of these that is on the page gets the light. */
  mark: string;
  title: [string, string];
  text: [string, string];
}
const EDITOR = { path: "/studio", href: (lang: Lang) => `/studio?demo=demo-${lang}&step=4` };
const STOPS: Stop[] = [
  { path: "/app", mark: "write", title: ["Start with a sentence", "একটি বাক্য দিয়ে শুরু"], text: ["Write what the video should say, in English or Bangla. Press Enter and it is made.", "ভিডিওতে কী বলা হবে লিখুন, বাংলা বা ইংরেজিতে। Enter চাপলেই ভিডিও তৈরি।"] },
  { path: "/app", mark: "posters", title: ["Or choose the look first", "অথবা আগে লুক বাছুন"], text: ["These posters say your sentence in different themes. Click one to make the video in that theme.", "পোস্টারগুলো আপনার বাক্যই নানা থিমে দেখায়। একটিতে ক্লিক করলে ভিডিওটি সেই থিমে তৈরি হয়।"] },
  { ...EDITOR, mark: "stage", title: ["Click the words to change them", "লেখায় ক্লিক করে বদলান"], text: ["This is a sample video, so try anything. Every piece of text in the picture can be edited where it stands.", "এটি নমুনা ভিডিও, যা খুশি করে দেখুন। ছবির প্রতিটি লেখা যেখানে আছে সেখানেই বদলানো যায়।"] },
  { ...EDITOR, mark: "timeline", title: ["Your scenes in a row", "দৃশ্যগুলো পরপর সাজানো"], text: ["Each card is a scene. Click one to work on it. The buttons below add, move or delete it, and Exact timing opens a timeline with seconds.", "প্রতিটি কার্ড একটি দৃশ্য। কাজ করতে ক্লিক করুন। নিচের বোতামে যোগ করা, সরানো ও মোছা যায়। “নিখুঁত সময়” চাপলে সেকেন্ডসহ টাইমলাইন খোলে।"] },
  { ...EDITOR, mark: "inspector", title: ["Everything about this scene", "এই দৃশ্যের সবকিছু"], text: ["Change its words, add a picture, or show it as a chart, a chat or a quiz. The other tabs change the look, captions and music of the whole video.", "লেখা বদলান, ছবি দিন, অথবা চার্ট, চ্যাট বা কুইজ হিসেবে দেখান। অন্য ট্যাবে পুরো ভিডিওর লুক, ক্যাপশন ও মিউজিক।"] },
  { ...EDITOR, mark: "steps", title: ["Five steps, in any order", "পাঁচটি ধাপ, যেকোনো ক্রমে"], text: ["Words is what is said, with your voice if you like. Look is the style. Preview plays it. Download saves the video file. You can always go back.", "“কথা” মানে যা বলা হবে, চাইলে নিজের কণ্ঠে। “লুক” মানে স্টাইল। “প্রিভিউ”-তে চালিয়ে দেখুন। “ডাউনলোড”-এ ফাইল সেভ হয়। যেকোনো সময় পেছনে ফেরা যায়।"] },
  { path: "/settings", mark: "key", title: ["The AI key is optional", "AI কী ঐচ্ছিক"], text: ["With a free Cloudflare key, AI times your voice word by word and designs the scenes. These steps show how to get one.", "ফ্রি Cloudflare কী থাকলে AI আপনার কণ্ঠের প্রতিটি শব্দের সময় মেলায় আর দৃশ্য সাজায়। কীভাবে নেবেন, ধাপগুলো এখানে।"] },
];

const useTour = create<{ i: number | null }>(() => ({ i: null }));
export const startTour = () => useTour.setState({ i: 0 });
const stop = () => useTour.setState({ i: null });

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const PAD = 8;
const find = (mark: string) => [...document.querySelectorAll<HTMLElement>(`[data-tour="${mark}"]`)].find((el) => el.offsetParent !== null || el.getClientRects().length > 0);

export function Tour() {
  const i = useTour((s) => s.i);
  return <AnimatePresence>{i === null ? null : <Walk key="walk" i={i} />}</AnimatePresence>;
}

function Walk({ i }: { i: number }) {
  const { L, N, lang } = useLang();
  const router = useRouter();
  const path = usePathname();
  const stopHere = STOPS[i];
  const [box, setBox] = useState<Box | null>(null);
  const [late, setLate] = useState(-1);
  const [tall, setTall] = useState(220);
  const [view, setView] = useState({ w: 0, h: 0 });
  const card = useRef<HTMLDivElement>(null);
  const here = path === stopHere.path;
  const last = i === STOPS.length - 1;
  const waiting = !box && late !== i;
  const go = (n: number) => {
    setBox(null);
    useTour.setState({ i: n });
  };

  useEffect(() => {
    if (!here) router.push(stopHere.href?.(lang) ?? stopHere.path);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- changing the language does not move the tour
  }, [here, stopHere, router]);
  // Nobody should walk ahead of a page that is still opening. If it takes very long, let them.
  useEffect(() => {
    const t = setTimeout(() => setLate(i), 9000);
    return () => clearTimeout(t);
  }, [i]);

  // The page may still be loading, scrolling or changing its layout, so the light follows its target.
  useEffect(() => {
    if (!here) return;
    let shown = false;
    const look = () => {
      const el = find(stopHere.mark);
      setView((v) => (v.w === innerWidth && v.h === innerHeight ? v : { w: innerWidth, h: innerHeight }));
      if (!el) return;
      let r = el.getBoundingClientRect();
      if (!shown && r.height > 0) {
        shown = true;
        const top = 90;
        if (r.top < top || r.bottom > innerHeight - 40) window.scrollBy({ top: r.top - (r.height > innerHeight * 0.6 ? top : (innerHeight - r.height) / 2), behavior: "instant" });
        r = el.getBoundingClientRect();
      }
      const next = { x: Math.max(4, r.left - PAD), y: Math.max(4, r.top - PAD), w: 0, h: 0 };
      next.w = Math.min(innerWidth - 4, r.right + PAD) - next.x;
      next.h = Math.min(innerHeight - 4, r.bottom + PAD) - next.y;
      setBox((b) => (b && Math.abs(b.x - next.x) + Math.abs(b.y - next.y) + Math.abs(b.w - next.w) + Math.abs(b.h - next.h) < 1 ? b : next));
    };
    look();
    const t = setInterval(look, 120);
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      clearInterval(t);
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, [here, stopHere]);

  useLayoutEffect(() => {
    if (card.current) setTall(card.current.offsetHeight);
  }, [i, lang, box, view]);
  useEffect(() => {
    card.current?.focus({ preventScroll: true });
  }, [i]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const wide = Math.min(380, view.w - 24);
  const place = (() => {
    if (!box) return { left: Math.max(12, (view.w - wide) / 2), top: view.h * 0.32, hung: false };
    const mid = Math.min(Math.max(12, box.x + box.w / 2 - wide / 2), view.w - wide - 12);
    const under = box.y + box.h;
    if (under + 26 + tall < view.h) return { left: mid, top: under + 22, hung: true };
    if (box.y - tall - 14 > 74) return { left: mid, top: box.y - tall - 14, hung: false };
    if (box.x + box.w + wide + 24 < view.w) return { left: box.x + box.w + 14, top: Math.max(84, box.y + 20), hung: false };
    if (box.x - wide - 24 > 0) return { left: box.x - wide - 14, top: Math.max(84, box.y + 20), hung: false };
    return { left: mid, top: view.h - tall - 16, hung: false };
  })();

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="pointer-events-none fixed inset-0 z-[58]">
      {box ? (
        <motion.div aria-hidden initial={false} animate={{ x: box.x, y: box.y, width: box.w, height: box.h }} transition={{ type: "spring", stiffness: 260, damping: 32 }} className="absolute top-0 left-0 rounded-[4px_4px_18px_18px] border-t-[5px] border-lime shadow-[0_0_0_200vmax_rgb(2_21_17/.78)]" />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-ink-deep/80" />
      )}
      <motion.div
        ref={card}
        role="dialog"
        aria-label={L("Tour", "ঘুরে দেখা")}
        aria-describedby="tour-text"
        tabIndex={-1}
        initial={false}
        animate={{ left: place.left, top: place.top }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" && !last && !waiting) go(i + 1);
          else if (e.key === "ArrowLeft" && i) go(i - 1);
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
        style={{ width: wide }}
        className="on-lime pointer-events-auto absolute rounded-[4px_4px_20px_20px] bg-lime p-5 pt-4 text-ink outline-none"
      >
        {/* Two strings tie the card to what it talks about. */}
        {place.hung ? [18, 82].map((x) => <span key={x} aria-hidden className="absolute -top-[23px] h-6 w-[3px] bg-lime" style={{ left: `${x}%` }} />) : null}
        <div className="flex items-start justify-between gap-3">
          <h2 className="big text-[30px]">{stopHere.title[lang === "bn" ? 1 : 0]}</h2>
          <IconButton icon={X} label={L("End the tour", "ঘুরে দেখা শেষ করুন")} onClick={stop} className="-mt-1 -mr-2 text-ink! hover:bg-ink/10!" />
        </div>
        <p id="tour-text" aria-live="polite" className="mt-2 text-[16px] leading-relaxed">{stopHere.text[lang === "bn" ? 1 : 0]}</p>
        <div className="mt-4 flex items-center gap-2">
          <span className="mr-auto text-[14px] text-ink/70 tabular-nums">{waiting ? L("Opening the page", "পেজ খুলছে") : L(`${i + 1} of ${STOPS.length}`, `${N(STOPS.length)}টির ${N(i + 1)}`)}</span>
          {i ? <IconButton icon={ArrowLeft} label={L("Back", "পেছনে")} onClick={() => go(i - 1)} className="text-ink! hover:bg-ink/10!" /> : null}
          {last ? <a href={page(lang, "/guide")} onClick={stop} className="px-1 text-[15px] font-[620] underline decoration-2 underline-offset-4">{L("Read the guide", "গাইড পড়ুন")}</a> : null}
          <Button tone="ink" busy={waiting && !last} onClick={() => (last ? stop() : go(i + 1))}>
            {last ? L("Done", "শেষ") : L("Next", "পরে")} {last ? null : <ArrowRight size={16} aria-hidden />}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Offered on the home page until there is a first video. It stands in the row of other ways to start. */
export function TourOffer() {
  const { L } = useLang();
  const mine = useProjects();
  const asked = useSearchParams().get("tour") === "1";
  const router = useRouter();
  useEffect(() => {
    if (!asked) return;
    startTour();
    router.replace("/app");
  }, [asked, router]);
  if (mine?.length) return null;
  return (
    <button type="button" onClick={startTour} className={cx("flex h-11 cursor-pointer items-center gap-2 px-1 text-[17px] font-[600] underline decoration-2 underline-offset-[6px] transition-[text-underline-offset] duration-200 hover:underline-offset-[9px]", !mine && "invisible")}>
      <Footprints size={18} aria-hidden /> {L("Take a one-minute tour", "এক মিনিটে ঘুরে দেখুন")}
    </button>
  );
}
