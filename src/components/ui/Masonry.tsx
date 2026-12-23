"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

/**
 * A wall of cards in different shapes. Each card has a place worked out from its shape, so when a
 * filter changes, cards glide to their new places and nothing is drawn again.
 */
export function Masonry<T>({ items, keyOf, ratio, span, foot = 0, min, gap = 26, className, children }: {
  items: T[];
  keyOf: (item: T) => string;
  /** Width divided by height. */
  ratio: (item: T, index: number) => number;
  /** How many columns a card would like to take. */
  span?: (item: T, index: number) => number;
  /** Height of the words below each card, in pixels. */
  foot?: number;
  /** The narrowest a column may get. */
  min: number;
  gap?: number;
  className?: string;
  children: (item: T, index: number) => ReactNode;
}) {
  const box = useRef<HTMLUListElement>(null);
  const [room, setRoom] = useState(0);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setRoom(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!room) return;
    const t = setTimeout(() => setSettled(true), 900);
    return () => clearTimeout(t);
  }, [room]);

  const { places, height } = useMemo(() => {
    const cols = Math.max(2, Math.floor((room + gap) / (min + gap)));
    const unit = (room - gap * (cols - 1)) / cols;
    const ends = Array<number>(cols).fill(0);
    const places: { x: number; y: number; w: number; h: number }[] = [];
    // Whether the lowest card of a column is a wide one. Wide cards in a pile look like a list.
    const wide = Array<boolean>(cols).fill(false);
    const queue = items.map((_, i) => i);
    while (queue.length) {
      // Of the next few cards and every place, take the pair that leaves the smallest hole.
      const low = Math.min(...ends);
      let best = { cost: Infinity, k: 0, c: 0, n: 1, top: 0 };
      for (let k = 0; k < Math.min(6, queue.length); k++) {
        const n = Math.min(cols, span?.(items[queue[k]], queue[k]) ?? 1);
        for (let c = 0; c + n <= cols; c++) {
          const run = ends.slice(c, c + n);
          const top = Math.max(...run);
          const cost = (top - Math.min(...run)) * 3 + (top - low) + k * 36 + (n > 1 && wide.slice(c, c + n).some(Boolean) ? 420 : 0);
          if (cost < best.cost - 1) best = { cost, k, c, n, top };
        }
      }
      const [i] = queue.splice(best.k, 1);
      const w = unit * best.n + gap * (best.n - 1);
      const h = w / ratio(items[i], i) + foot;
      for (let c = best.c; c < best.c + best.n; c++) {
        ends[c] = best.top + h + gap;
        wide[c] = best.n > 1;
      }
      places[i] = { x: best.c * (unit + gap), y: best.top, w, h };
    }
    return { places, height: Math.max(0, ...ends) };
  }, [items, room, min, gap, foot, ratio, span]);

  return (
    <ul ref={box} className={className} style={{ position: "relative", height: room ? height : 900 }}>
      <AnimatePresence initial={false}>
        {room
          ? items.map((item, i) => {
              const p = places[i];
              return (
                <motion.li
                  key={keyOf(item)}
                  className="absolute top-0 left-0"
                  style={{ width: p.w, height: p.h }}
                  initial={{ opacity: 0, x: p.x, y: p.y + 50 }}
                  animate={{ opacity: 1, x: p.x, y: p.y }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                  transition={{ type: "spring", stiffness: 210, damping: 27, delay: settled ? 0 : Math.min(0.5, i * 0.035) }}
                >
                  {children(item, i)}
                </motion.li>
              );
            })
          : null}
      </AnimatePresence>
    </ul>
  );
}
