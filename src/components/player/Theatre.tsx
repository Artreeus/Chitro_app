"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import type { ThemeConfig } from "@/lib/themes/types";
import { IconButton, useDialog } from "../ui";

/** Black or white, whichever can be read on this colour. */
export function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#041e19" : "#f4f7f5";
}

/**
 * One poster, large, hanging from the top of the window in its own colours. The arrows swing it
 * away and let the next one drop.
 */
export function Theatre({ id, theme, title, stage, children, onClose, onStep }: { id: string | null; theme: ThemeConfig | null; title: string; stage: ReactNode; children: ReactNode; onClose: () => void; onStep: (by: number) => void }) {
  return (
    <AnimatePresence>
      {id && theme ? (
        <Room id={id} theme={theme} title={title} stage={stage} onClose={onClose} onStep={onStep}>
          {children}
        </Room>
      ) : null}
    </AnimatePresence>
  );
}

function Room({ id, theme, title, stage, children, onClose, onStep }: { id: string; theme: ThemeConfig; title: string; stage: ReactNode; children: ReactNode; onClose: () => void; onStep: (by: number) => void }) {
  const { L } = useLang();
  const ref = useDialog(true, onClose);
  const [dir, setDir] = useState(1);
  const step = (by: number) => {
    setDir(by);
    onStep(by);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select,[role="radio"]')) return;
      if (document.querySelectorAll('[role="dialog"]').length > 1) return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="covers fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-ink">
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="relative grid min-h-full outline-none lg:grid-cols-[minmax(0,1.25fr)_minmax(400px,1fr)]">
        <div className="relative flex min-h-[70dvh] items-start justify-center overflow-hidden px-4 pb-8 transition-colors duration-500 lg:sticky lg:top-0 lg:h-dvh" style={{ background: `color-mix(in srgb, ${theme.palette.accent} 78%, #041e19)` }}>
          <AnimatePresence mode="popLayout" initial custom={dir}>
            <motion.div
              key={id}
              custom={dir}
              variants={{
                in: { y: "-110%", rotate: 3 },
                on: { y: 0, rotate: 0, x: 0 },
                out: (d: number) => ({ x: d > 0 ? "-130%" : "130%", rotate: d > 0 ? 14 : -14, transition: { duration: 0.35, ease: "easeIn" } }),
              }}
              initial="in"
              animate="on"
              exit="out"
              transition={{ type: "spring", stiffness: 120, damping: 14 }}
              style={{ transformOrigin: "50% -120px" }}
              className="relative"
            >
              {/* Two strings up to the edge of the window. */}
              <span aria-hidden className="absolute bottom-full left-[18%] -mb-14 h-[60dvh] w-[3px] bg-ink" />
              <span aria-hidden className="absolute right-[18%] bottom-full -mb-14 h-[60dvh] w-[3px] bg-ink" />
              <div className="relative mt-14">{stage}</div>
            </motion.div>
          </AnimatePresence>
          <div className="absolute bottom-5 left-5 flex gap-1">
            <IconButton icon={ChevronLeft} size={24} label={L("Previous", "আগেরটি")} onClick={() => step(-1)} className="h-12 w-12 bg-ink text-lime hover:bg-ink-deep" />
            <IconButton icon={ChevronRight} size={24} label={L("Next", "পরেরটি")} onClick={() => step(1)} className="h-12 w-12 bg-ink text-lime hover:bg-ink-deep" />
          </div>
        </div>
        <motion.div key={`${id}-words`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ type: "spring", stiffness: 200, damping: 26, delay: 0.08 }} className="px-6 pt-8 pb-12 lg:px-12 lg:pt-14">
          <h2 className="big pr-14 text-[clamp(38px,4.6vw,68px)]">{title}</h2>
          {children}
        </motion.div>
        <IconButton icon={X} size={24} label={L("Close", "বন্ধ করুন")} onClick={onClose} className="fixed! top-5 right-5 z-10 h-12 w-12 bg-ink text-fog" />
      </div>
    </motion.div>
  );
}
