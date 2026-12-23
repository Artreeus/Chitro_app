"use client";
import { Search } from "lucide-react";
import { createElement, useMemo, useState } from "react";
import { useLang } from "@/lib/i18n";
import { iconNames, resolveIcon } from "@/lib/renderer/icons";
import { Modal, cx } from "../ui";

/** Draws a Lucide icon by name, from the same data the video renderer uses. */
export function IconByName({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {resolveIcon(name).map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}

const POPULAR = ["sparkles", "lightbulb", "rocket", "trending-up", "target", "trophy", "heart", "star", "clock", "calendar", "users", "book-open", "graduation-cap", "brain", "zap", "flame", "shield-check", "banknote", "chart-column", "globe", "map-pin", "house", "smartphone", "camera", "message-circle", "megaphone", "circle-check", "triangle-alert", "leaf", "sun", "moon", "coffee", "utensils", "stethoscope", "briefcase", "landmark", "scale", "music", "gift", "thumbs-up"];

export function IconPicker({ open, value, onPick, onClose }: { open: boolean; value: string; onPick: (name: string) => void; onClose: () => void }) {
  const { L, N } = useLang();
  const [q, setQ] = useState("");
  const [max, setMax] = useState(144);
  const found = useMemo(() => {
    const all = iconNames();
    const s = q.trim().toLowerCase().replace(/\s+/g, "-");
    if (!s) return [...POPULAR.filter((n) => all.includes(n)), ...all.filter((n) => !POPULAR.includes(n))];
    return all.filter((n) => n.includes(s)).sort((a, b) => Number(!a.startsWith(s)) - Number(!b.startsWith(s)));
  }, [q]);
  return (
    <Modal open={open} onClose={onClose} title={L("Choose an icon", "আইকন বাছুন")} wide>
      <label className="relative block">
        <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-moss" aria-hidden />
        <input autoFocus className="field pl-9" value={q} onChange={(e) => { setQ(e.target.value); setMax(144); }} placeholder={L(`Search ${iconNames().length} icons, like heart or book`, `${N(iconNames().length)}টি আইকনে খুঁজুন, ইংরেজিতে, যেমন heart বা book`)} aria-label={L("Search icons", "আইকন খুঁজুন")} />
      </label>
      <div className="mt-4 grid h-[46vh] auto-rows-min grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-1.5 overflow-y-auto">
        {found.slice(0, max).map((n) => (
          <button key={n} type="button" title={n} aria-label={n} onClick={() => { onPick(n); onClose(); }} className={cx("grid h-14 cursor-pointer place-items-center rounded-[4px_4px_14px_14px] transition-colors", n === value ? "bg-lime text-ink" : "text-mist hover:bg-card-2 hover:text-fog")}>
            <IconByName name={n} size={24} />
          </button>
        ))}
        {found.length > max ? (
          <button type="button" onClick={() => setMax(max + 300)} className="col-span-full h-10 cursor-pointer text-sm text-mist hover:text-fog">
            {L("Show more", "আরও দেখান")}
          </button>
        ) : null}
        {!found.length ? <p className="col-span-full py-10 text-center text-sm text-mist">{L("No icon has that name. Try a simpler English word.", "এই নামে আইকন নেই। সহজ কোনো ইংরেজি শব্দ দিয়ে দেখুন।")}</p> : null}
      </div>
    </Modal>
  );
}
