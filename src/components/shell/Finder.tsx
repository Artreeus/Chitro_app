"use client";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Clapperboard, Footprints, Gamepad2, KeyRound, Keyboard, Languages, LayoutTemplate, Mic, Palette, Plus, Search, Settings2, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { create } from "zustand";
import { useProjects } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { TEMPLATE_INFO } from "@/lib/labels";
import { isPlayable } from "@/lib/play/state";
import { at as page } from "@/lib/site";
import { TEMPLATES, templatePreview } from "@/lib/templates";
import { GALLERY, is3D } from "@/lib/themes/registry";
import { cx, useDialog } from "../ui";
import { openShortcuts } from "./Shortcuts";
import { NAV } from "./Shell";
import { startTour } from "./Tour";

const useOpen = create<{ open: boolean }>(() => ({ open: false }));
export const openFinder = () => useOpen.setState({ open: true });
const close = () => useOpen.setState({ open: false });

interface Row {
  id: string;
  group: string;
  icon: LucideIcon;
  label: string;
  hint?: string;
  /** Everything it can be found by, in both languages. */
  words: string;
  color?: string;
  run: () => void;
}

/** One place to find any video, template, theme or action. Opens with Ctrl K. */
export function Finder() {
  const open = useOpen((s) => s.open);
  return <AnimatePresence>{open ? <Sheet /> : null}</AnimatePresence>;
}

function Sheet() {
  const { L, lang, setLang } = useLang();
  const router = useRouter();
  const mine = useProjects();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const ref = useDialog(true, close);

  const rows = useMemo<Row[]>(() => {
    const go = (href: string) => () => router.push(href);
    const act = L("Do", "কাজ");
    const actions: Row[] = [
      { id: "new", group: act, icon: Plus, label: L("New video", "নতুন ভিডিও"), hint: "N", words: "new video create start নতুন ভিডিও তৈরি শুরু", run: go("/studio?new=1") },
      { id: "voice", group: act, icon: Mic, label: L("Record or upload a voice", "কণ্ঠ রেকর্ড বা আপলোড"), words: "record upload voice audio mic কণ্ঠ রেকর্ড অডিও আপলোড", run: go("/studio?new=1") },
      { id: "lang", group: act, icon: Languages, label: lang === "en" ? "অ্যাপটি বাংলায় দেখুন" : "Use the app in English", words: "language bangla bengali english ভাষা বাংলা ইংরেজি", run: () => setLang(lang === "en" ? "bn" : "en") },
      { id: "keys", group: act, icon: Keyboard, label: L("Keyboard shortcuts", "কিবোর্ড শর্টকাট"), hint: "?", words: "keyboard shortcuts keys help কিবোর্ড শর্টকাট সাহায্য", run: openShortcuts },
      { id: "tour", group: act, icon: Footprints, label: L("Take the tour", "ঘুরে দেখুন"), words: "tour help how start walkthrough সাহায্য ট্যুর নিয়ম শেখা", run: startTour },
      { id: "guide", group: act, icon: BookOpen, label: L("Guide: how to use Chitro", "গাইড: চিত্র ব্যবহারের নিয়ম"), words: "guide help manual how to tutorial গাইড সাহায্য নিয়ম", run: () => location.assign(page(lang, "/guide")) },
      { id: "key-guide", group: act, icon: KeyRound, label: L("Guide: get a free Cloudflare AI key", "গাইড: ফ্রি Cloudflare AI কী নেওয়া"), words: "guide cloudflare key token account id neurons কী টোকেন নিউরন", run: () => location.assign(page(lang, "/guide/cloudflare-key")) },
      ...NAV.map((n) => ({ id: n.href, group: act, icon: n.icon as LucideIcon, label: L(n.en, n.bn), words: `${n.en} ${n.bn}`, run: go(n.href) })),
      { id: "settings", group: act, icon: Settings2, label: L("Settings and AI key", "সেটিংস ও AI কী"), words: "settings cloudflare key token brand logo সেটিংস কী ব্র্যান্ড লোগো", run: go("/settings") },
    ];
    const videos = (mine ?? []).map((r): Row => ({ id: r.id, group: L("My videos", "আমার ভিডিও"), icon: Clapperboard, label: r.name || L("Untitled video", "নামহীন ভিডিও"), words: `${r.name} ${r.data.script}`, run: go(`/studio?id=${r.id}${r.data.scenes.length ? "&step=4" : ""}`) }));
    const templates = TEMPLATES.map((t): Row => {
      const plays = isPlayable(templatePreview(t, lang));
      return { id: `t-${t.id}`, group: L("Templates", "টেমপ্লেট"), icon: plays ? Gamepad2 : LayoutTemplate, label: t[lang].name, hint: TEMPLATE_INFO[t.kind][lang], words: `${t.en.name} ${t.bn.name} ${t.blurb.en} ${t.blurb.bn} ${t.kind} ${plays ? "interactive quiz play ইন্টার‍্যাক্টিভ" : ""} template`, run: go(`/templates?open=${t.id}`) };
    });
    const themes = GALLERY.map((t): Row => ({ id: `h-${t.id}`, group: L("Themes", "থিম"), icon: Palette, label: t.name[lang], hint: is3D(t) ? "3D" : undefined, color: t.palette.accent, words: `${t.name.en} ${t.name.bn} ${t.tags.join(" ")} ${t.blurb.en} theme style থিম`, run: go(`/themes?open=${t.id}`) }));
    return [...actions, ...videos, ...templates, ...themes];
  }, [L, lang, mine, router, setLang]);

  const found = useMemo(() => {
    const ask = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!ask.length) return [...rows.filter((r) => r.icon === Clapperboard && r.id !== "/videos").slice(0, 4), ...rows.slice(0, 4), ...rows.filter((r) => r.icon === Gamepad2).slice(0, 4)];
    const score = (r: Row) => (r.label.toLowerCase().startsWith(ask[0]) ? 0 : r.label.toLowerCase().includes(ask[0]) ? 1 : 2);
    return rows.filter((r) => ask.every((w) => `${r.label} ${r.words}`.toLowerCase().includes(w))).sort((a, b) => score(a) - score(b)).slice(0, 14);
  }, [q, rows]);
  // Rows of one group stay together, in the order in which the groups first appear.
  const groups = [...new Set(found.map((r) => r.group))];
  const list = groups.flatMap((g) => found.filter((r) => r.group === g));
  const pick = (r: Row | undefined) => {
    if (!r) return;
    close();
    r.run();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className="fixed inset-0 z-[60] flex justify-center bg-ink-deep/85 px-3" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={L("Search", "খুঁজুন")} initial={{ y: -90 }} animate={{ y: 0 }} exit={{ y: -60 }} transition={{ type: "spring", stiffness: 380, damping: 32 }} className="mt-[13px] flex h-fit max-h-[82dvh] w-full max-w-2xl flex-col rounded-b-[24px] bg-card outline-none">
        <div className="flex items-center gap-3 border-t-[7px] border-lime px-6">
          <Search size={22} className="text-lime" aria-hidden />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAt(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setAt((n) => Math.min(list.length - 1, n + 1));
              else if (e.key === "ArrowUp") setAt((n) => Math.max(0, n - 1));
              else if (e.key === "Enter") pick(list[at]);
              else return;
              e.preventDefault();
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="finder-list"
            aria-activedescendant={list[at] ? `find-${list[at].id}` : undefined}
            aria-label={L("Search", "খুঁজুন")}
            placeholder={L("Quiz, 3D, birthday, a word you once wrote", "কুইজ, থ্রিডি, জন্মদিন, আপনার লেখা কোনো শব্দ")}
            className="h-17 min-w-0 flex-1 bg-transparent text-[22px] font-[600] outline-none placeholder:font-[430] placeholder:text-moss"
          />
        </div>
        <div id="finder-list" role="listbox" aria-label={L("Results", "ফলাফল")} className="min-h-0 overflow-y-auto px-3 pb-4">
          {list.map((r, i) => (
            <div key={r.id}>
              {i === 0 || list[i - 1].group !== r.group ? <p className="px-3 pt-3 pb-1 text-[13.500px] text-moss">{r.group}</p> : null}
              <div
                id={`find-${r.id}`}
                role="option"
                aria-selected={i === at}
                ref={(el) => {
                  if (i === at) el?.scrollIntoView({ block: "nearest" });
                }}
                onPointerMove={() => setAt(i)}
                onClick={() => pick(r)}
                className={cx("flex h-11 cursor-pointer items-center gap-3 rounded-[3px_3px_12px_12px] px-3 text-[16px]", i === at ? "bg-lime font-[620] text-ink" : "text-fog")}
              >
                {r.color ? <span className="h-4 w-4 rounded-[2px_2px_6px_6px]" style={{ background: r.color }} /> : <r.icon size={17} className={i === at ? "" : "text-moss"} aria-hidden />}
                <span className="min-w-0 flex-1 truncate">{r.label}</span>
                {r.hint ? <span className={cx("text-[13px]", i === at ? "text-ink/70" : "text-moss")}>{r.hint}</span> : null}
              </div>
            </div>
          ))}
          {!list.length ? <p className="px-3 py-8 text-mist">{L("Nothing found. Try one word, in English or Bangla.", "কিছু পাওয়া যায়নি। একটি শব্দ দিয়ে খুঁজুন, বাংলা বা ইংরেজিতে।")}</p> : null}
        </div>
      </motion.div>
    </motion.div>
  );
}
