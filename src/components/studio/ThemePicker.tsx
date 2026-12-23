"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { themeSample } from "@/lib/demos";
import { useProjectImages } from "@/lib/hooks";
import { useLang } from "@/lib/i18n";
import { TAG_INFO } from "@/lib/labels";
import type { Scene, VideoProject } from "@/lib/schema";
import { GALLERY } from "@/lib/themes/registry";
import { LiveCanvas } from "../player/LiveCanvas";
import { Button, IconButton, Tabs, cx, useDialog } from "../ui";

/** Every theme. With a scene, every card shows your own words instead of a sample. `short` starts with a few and a button for the rest. */
export function ThemeGrid({ project, scene, onPick, className, short }: { project: VideoProject; scene?: Scene | null; onPick: (id: string) => void; className?: string; short?: number }) {
  const { L, N, lang } = useLang();
  const [all, setAll] = useState(!short);
  const images = useProjectImages(project);
  const [tag, setTag] = useState("all");
  const { aspect, language, themeId, options } = project;
  const cards = useMemo(
    () =>
      GALLERY.map((t) => {
        if (!scene) return { t, p: themeSample(t, language, aspect) };
        const len = scene.end - scene.start;
        const p: VideoProject = { ...project, themeId: t.id, words: [], duration: len, scenes: [{ ...scene, start: 0, end: len, layout: scene.layout === "kinetic-text" ? "hero-title" : scene.layout }], options: { ...options, captions: false, progressBar: false, waveform: false } };
        return { t, p };
      }),
    // The cards need new drawings only when these change, not on every edit elsewhere.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scene, aspect, language, options],
  );
  const found = cards.filter(({ t }) => tag === "all" || (t.tags as string[]).includes(tag));
  let shown = found;
  if (!all && short && found.length > short) {
    shown = found.slice(0, short);
    // The theme in use is always among the first few.
    const mine = found.find(({ t }) => t.id === themeId);
    if (mine && !shown.includes(mine)) shown = [mine, ...shown.slice(0, short - 1)];
  }
  return (
    <div>
      {/* The filter comes with the full list. For a first few there is nothing to filter. */}
      {all ? <Tabs label={L("Filter by mood", "ধরন অনুযায়ী বাছুন")} value={tag} onChange={setTag} className="mx-0! mb-4 px-0!" options={Object.entries(TAG_INFO).map(([k, v]) => ({ value: k, label: v[lang] }))} /> : null}
      <ul className={cx("grid gap-3", className ?? (aspect === "16:9" ? "grid-cols-2" : "grid-cols-3"))}>
        {shown.map(({ t, p }) => {
            const on = t.id === themeId;
            return (
              <li key={t.id}>
                <button type="button" onClick={() => onPick(t.id)} aria-pressed={on} className="group block w-full cursor-pointer text-left">
                  <span className={cx("relative block overflow-hidden rounded-[3px_3px_12px_12px] outline-[3px] outline-offset-2 transition-transform duration-300 ease-(--ease-spring) group-hover:-translate-y-1", on ? "outline-lime" : "outline-transparent")}>
                    <LiveCanvas project={p} motion="hover" poster={2} images={images} standIn={`theme-${t.id}-${language}`} eager={on} label={t.name[lang]} className="block w-full" />
                  </span>
                  <span className={cx("mt-1.5 block truncate text-[14px]", on ? "font-[650] text-lime" : "text-mist group-hover:text-fog")}>{t.name[lang]}</span>
                </button>
              </li>
            );
          })}
      </ul>
      {shown.length < found.length ? (
        <Button className="mt-3 w-full" onClick={() => setAll(true)}>
          {L(`Show all ${found.length} styles`, `সব ${N(found.length)}টি স্টাইল দেখান`)}
        </Button>
      ) : null}
    </div>
  );
}

export function ThemeDrawer({ open, onClose, project, onPick }: { open: boolean; onClose: () => void; project: VideoProject; onPick: (id: string) => void }) {
  const { L } = useLang();
  const ref = useDialog(open, onClose);
  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-50 flex justify-end bg-ink-deep/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.aside ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={L("Try another look", "অন্য লুক দেখুন")} initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 280, damping: 32 }} className="flex h-full w-full max-w-[700px] flex-col border-t-[7px] border-lime bg-card outline-none">
            <div className="flex items-center justify-between px-6 pt-5 pb-2">
              <h2 className="big text-[32px]">{L("Try another look", "অন্য লুক দেখুন")}</h2>
              <IconButton icon={X} label={L("Close", "বন্ধ করুন")} onClick={onClose} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-3 pb-8">
              <ThemeGrid
                project={project}
                scene={project.scenes[0]}
                className={project.aspect === "16:9" ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}
                onPick={(id) => {
                  onPick(id);
                  onClose();
                }}
              />
            </div>
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
