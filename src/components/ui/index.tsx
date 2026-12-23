"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { create } from "zustand";
import { useLang } from "@/lib/i18n";
import { buttonClass, cx, type Tone } from "./classes";

export { buttonClass, cx };
export const spring = { type: "spring", stiffness: 420, damping: 32 } as const;

/* --------------------------------------------------------------- button */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  busy?: boolean;
}
export function Button({ tone = "soft", size = "md", icon: Icon, busy, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button type="button" {...rest} disabled={disabled || busy} className={cx(buttonClass(tone, size), className)}>
      {busy ? <Spinner /> : Icon ? <Icon size={size === "sm" ? 15 : size === "lg" ? 20 : 17} aria-hidden /> : null}
      {children}
    </button>
  );
}
export function IconButton({ icon: Icon, label, active, className, size = 18, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; active?: boolean; size?: number }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      {...rest}
      className={cx("grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-[4px_4px_12px_12px] transition-[background-color,color,transform] duration-200 ease-(--ease-spring) active:scale-90 disabled:pointer-events-none disabled:opacity-30", active ? "bg-lime text-ink" : "text-mist hover:bg-card-2 hover:text-fog", className)}
    >
      <Icon size={size} aria-hidden />
    </button>
  );
}
export const Spinner = () => <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />;

/* ---------------------------------------------------------------- fields */

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-[14px] font-medium text-mist">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[13px] leading-relaxed text-moss">{hint}</span> : null}
    </label>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="group flex w-full cursor-pointer items-center justify-between gap-4 py-1.5 text-left">
      <span>
        <span className="block text-[15px] text-fog">{label}</span>
        {hint ? <span className="block text-[13px] text-moss">{hint}</span> : null}
      </span>
      {/* A weight on a line: it slides along, and glows when it is on. */}
      <span className="relative h-6 w-11 shrink-0">
        <span className={cx("absolute inset-x-0 top-0 h-[5px] rounded-full transition-colors", checked ? "bg-lime" : "bg-line-2")} />
        <span className={cx("absolute top-0 h-6 w-5 rounded-[3px_3px_10px_10px] transition-all duration-300 ease-(--ease-spring) group-active:h-5", checked ? "left-6 bg-lime" : "left-0 bg-moss")} />
      </span>
    </button>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label, full, dark }: { value: T; options: { value: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; label: string; full?: boolean; dark?: boolean }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cx("relative inline-flex rounded-[0_0_13px_13px] pt-[4px]", full && "flex w-full", dark ? "bg-ink/10" : "bg-ink-deep")}>
      <span aria-hidden className={cx("absolute inset-x-0 top-0 h-[4px] rounded-full", dark ? "bg-ink" : "bg-line-2")} />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cx("relative flex h-8 cursor-pointer items-center justify-center px-3 text-[14px] transition-colors", full && "flex-1", on ? cx("font-[650]", dark ? "text-lime" : "text-ink") : dark ? "text-ink/75 hover:text-ink" : "text-mist hover:text-fog")}
          >
            {on ? <motion.span layoutId={id} className={cx("absolute -top-[4px] right-0 bottom-0 left-0 rounded-[2px_2px_12px_12px]", dark ? "bg-ink" : "bg-lime")} transition={spring} /> : null}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Filter words. The chosen one hangs from the line that runs above them all. */
export function Tabs<T extends string>({ value, options, onChange, label, className, full }: { value: T; options: { value: T; label: string; count?: string }[]; onChange: (v: T) => void; label: string; className?: string; full?: boolean }) {
  const id = useId();
  return (
    <div className={cx("rail relative -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0", className)}>
      <div role="group" aria-label={label} className={cx("relative flex min-w-full border-t-[5px] border-line-2", full ? "w-full" : "w-max")}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(o.value)} className={cx("relative h-11 cursor-pointer whitespace-nowrap transition-colors", full ? "flex-auto px-1 text-[14px] sm:text-[15px]" : "px-4 text-[15px]", on ? "font-[650] text-ink" : "text-mist hover:text-fog")}>
              {on ? <motion.span layoutId={id} className="absolute -top-[5px] right-0 bottom-0 left-0 rounded-[0_0_14px_14px] bg-lime" transition={spring} /> : null}
              <span className="relative">
                {o.label}
                {o.count ? <span className={cx("ml-1.5 text-[13px] tabular-nums", on ? "text-ink/70" : "text-moss")}>{o.count}</span> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Slider({ label, value, min = 0, max = 1, step = 0.05, onChange, format }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-[14px] text-mist">
        {label}
        <span className="text-fog tabular-nums">{format ? format(value) : `${Math.round(value * 100)}%`}</span>
      </span>
      <input type="range" className="w-full cursor-pointer" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Meter({ value, tone = "lime", label }: { value: number; tone?: "lime" | "coral"; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-ink-deep">
      <div className={cx("h-full rounded-full transition-[width] duration-500 ease-(--ease-soft)", tone === "lime" ? "bg-lime" : "bg-coral")} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** For what most people never need: one line that says what is inside, and opens on a click. */
export function Fold({ title, note, children, className, open }: { title: string; note?: ReactNode; children: ReactNode; className?: string; open?: boolean }) {
  return (
    <details open={open || undefined} className={cx("fold group/fold relative border-t-[5px] border-line-2", className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-2 text-mist transition-colors hover:text-fog [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-[15.500px] font-[620] text-fog">{title}</span>
          {note ? <span className="block text-[13.500px] leading-snug text-moss">{note}</span> : null}
        </span>
        <ChevronDown size={19} aria-hidden className="shrink-0 transition-transform duration-300 ease-(--ease-spring) group-open/fold:rotate-180" />
      </summary>
      <div className="px-[3px] pt-2 pb-5">{children}</div>
    </details>
  );
}

export interface MenuItem {
  icon: LucideIcon;
  text: string;
  run?: () => void;
  href?: string;
  lang?: string;
}
/** A short list behind one button, for things that are needed now and then. Every line says what it does. */
export function Menu({ icon: Icon, label, items, className }: { icon: LucideIcon; label: string; items: MenuItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = () => [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
  useEffect(() => {
    if (!open) return;
    list()[0]?.focus();
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const close = () => {
    setOpen(false);
    box.current?.querySelector<HTMLElement>("button")?.focus();
  };
  const line = "flex h-12 w-full cursor-pointer items-center gap-3 px-5 text-left text-[15.500px] whitespace-nowrap text-mist outline-none transition-colors hover:bg-line-2 hover:text-fog focus-visible:bg-line-2 focus-visible:text-fog";
  return (
    <div
      ref={box}
      className={cx("relative", className)}
      onKeyDown={(e) => {
        if (!open) return;
        const all = list();
        const at = all.indexOf(document.activeElement as HTMLElement);
        if (e.key === "Escape" || e.key === "Tab") close();
        else if (e.key === "ArrowDown") all[(at + 1) % all.length]?.focus();
        else if (e.key === "ArrowUp") all[(at - 1 + all.length) % all.length]?.focus();
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <IconButton icon={Icon} label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} />
      <AnimatePresence>
        {open ? (
          <motion.div role="menu" aria-label={label} initial={{ opacity: 0, scaleY: 0.7 }} animate={{ opacity: 1, scaleY: 1 }} exit={{ opacity: 0, scaleY: 0.85 }} transition={{ type: "spring", stiffness: 420, damping: 28 }} style={{ transformOrigin: "50% 0" }} className="absolute top-[calc(100%+6px)] right-0 z-50 overflow-hidden rounded-b-[18px] border-t-[5px] border-lime bg-card-2 pb-2 shadow-2xl shadow-black/50">
            {items.map(({ icon: I, text, run, href, lang }) =>
              href ? (
                <Link key={text} role="menuitem" tabIndex={-1} href={href} className={line} onClick={() => setOpen(false)}>
                  <I size={17} aria-hidden /> {text}
                </Link>
              ) : (
                <button key={text} type="button" role="menuitem" tabIndex={-1} lang={lang} className={line} onClick={() => { close(); run?.(); }}>
                  <I size={17} aria-hidden /> {text}
                </button>
              ),
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export const Key = ({ children }: { children: ReactNode }) => <kbd className="rounded-[3px_3px_7px_7px] bg-ink-deep px-2 py-0.5 font-mono text-[12px] text-mist">{children}</kbd>;

/* ---------------------------------------------------------------- dialog */

/** Keeps the keyboard inside an open dialog, closes it on Escape and returns to where you were. */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      const box = ref.current;
      if (!box) return;
      // Only the topmost dialog listens.
      const all = document.querySelectorAll('[role="dialog"]');
      if (all.length && all[all.length - 1] !== box) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== "Tab") return;
      const f = [...box.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([type="hidden"]),textarea,select,[tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement !== edge && !(document.activeElement === box && e.shiftKey)) return;
      e.preventDefault();
      (e.shiftKey ? f[f.length - 1] : f[0]).focus();
    };
    document.addEventListener("keydown", key);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
      before?.focus({ preventScroll: true });
    };
  }, [open]);
  return ref;
}

/** Drops from the top edge on its line, and settles. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const { L } = useLang();
  const ref = useDialog(open, onClose);
  return (
    <AnimatePresence>
      {open ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-ink-deep/85 px-4 pb-10" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} initial={{ y: "-60%", rotate: -1.5 }} animate={{ y: 0, rotate: 0 }} exit={{ y: "-30%", opacity: 0 }} transition={{ type: "spring", stiffness: 230, damping: 23 }} style={{ transformOrigin: "50% 0" }} className={cx("h-fit w-full rounded-b-[24px] bg-card outline-none", wide ? "max-w-5xl" : "max-w-lg")}>
            <div className="h-[7px] bg-lime" />
            <div className="flex items-start justify-between gap-4 px-6 pt-5">
              <h2 className="big text-[28px]">{title}</h2>
              <IconButton icon={X} label={L("Close", "বন্ধ করুন")} onClick={onClose} className="-mt-1 -mr-2" />
            </div>
            <div className="px-6 pt-4 pb-7">{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ---------------------------------------------------------------- toasts */

interface Toast {
  id: number;
  text: string;
  tone: "ok" | "error";
  action?: { label: string; run: () => void };
}
const useToasts = create<{ list: Toast[] }>(() => ({ list: [] }));
let toastId = 0;
const drop = (id: number) => useToasts.setState((s) => ({ list: s.list.filter((t) => t.id !== id) }));
export function toast(text: string, tone: Toast["tone"] = "ok", action?: Toast["action"]): void {
  const id = ++toastId;
  useToasts.setState((s) => ({ list: [...s.list.filter((t) => t.text !== text), { id, text, tone, action }].slice(-3) }));
  setTimeout(() => drop(id), tone === "error" ? 9000 : action ? 8000 : 3800);
}
export function Toasts() {
  const list = useToasts((s) => s.list);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[70] flex flex-col items-center gap-2">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 30, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16 }} transition={spring} className={cx("pointer-events-auto flex max-w-xl items-center gap-4 rounded-[5px_5px_16px_16px] px-5 py-3 text-[15px] shadow-2xl shadow-black/40", t.tone === "error" ? "bg-coral text-ink" : "bg-fog text-ink")}>
            <span>{t.text}</span>
            {t.action ? (
              <button type="button" onClick={() => { t.action!.run(); drop(t.id); }} className="cursor-pointer font-[700] whitespace-nowrap underline decoration-2 underline-offset-4">
                {t.action.label}
              </button>
            ) : null}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
