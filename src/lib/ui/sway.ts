"use client";
import { useEffect, useRef } from "react";
import { isCalm, onCalm } from "./calm";

/**
 * Things that hang, swing. Every hanging element is a small pendulum. They share one loop, which
 * sleeps as soon as nothing that hangs is on the screen.
 */
interface Bob {
  el: HTMLElement;
  /** Angle and speed, in degrees. */
  a: number;
  v: number;
  /** Shorter strings swing faster. */
  k: number;
  phase: number;
  seen: boolean;
  held: boolean;
  /** Light enough for the wind: gusts cross the window, and the pointer stirs the air. 0 for heavy things. */
  light: number;
  /** Its middle, on the page. */
  x: number;
  y: number;
}
const bobs = new Set<Bob>();
let raf = 0;
let before = 0;
let begun = 0;

/** A gust takes a second and a half from the left edge to the right, and the next one is nine seconds behind. */
const GUST = { every: 9, first: 2.6, cross: 1.5 };
function gust(x: number, now: number): number {
  const s = (now - begun) / 1000 - GUST.first;
  if (s < -0.5) return 0;
  const front = ((s % GUST.every) / GUST.cross) * innerWidth;
  const d = (x - front) / (innerWidth * 0.13);
  return Math.exp(-d * d);
}

function loop(now: number): void {
  const dt = Math.min(0.04, (now - before) / 1000 || 0.016);
  before = now;
  let moving = false;
  for (const b of bobs) {
    if (!b.seen) continue;
    // A breeze too faint to notice on its own keeps a row from ever looking frozen.
    const air = b.held ? 0 : Math.sin(now / 1900 + b.phase) * (b.light ? 0.9 : 0.5);
    // Wind from the left carries the lower end to the right, which is a turn against the clock.
    if (b.light) b.v -= gust(b.x, now) * 210 * b.light * dt;
    b.v += (-(b.a - air) * b.k * (b.held ? 3 : 1) - b.v * (b.held ? 9 : 1.35)) * dt;
    b.a = Math.max(-24, Math.min(24, b.a + b.v * dt));
    b.el.style.rotate = `${b.a.toFixed(3)}deg`;
    moving = true;
  }
  raf = moving ? requestAnimationFrame(loop) : 0;
}
function wake(): void {
  if (raf || isCalm()) return;
  before = performance.now();
  begun ||= before;
  raf = requestAnimationFrame(loop);
}

/** Pushes one element, or everything that hangs. */
export function push(speed: number, el?: HTMLElement | null): void {
  for (const b of bobs) if (b.seen && (!el || b.el === el)) b.v += speed * (el ? 1 : 0.7 + 0.6 * Math.abs(Math.sin(b.phase)));
  wake();
}

/** Adds speed, but never more than makes it swing `most` degrees. Many small pushes would add up to a storm. */
function rock(b: Bob, speed: number, most: number): void {
  const top = most * Math.sqrt(b.k);
  if (Math.abs(b.v + speed) < Math.max(top, Math.abs(b.v))) b.v += speed;
}

const near = (b: Bob, e: PointerEvent, reach: number) => Math.max(0, 1 - Math.hypot(b.x - e.clientX - scrollX, b.y - e.clientY - scrollY) / reach);
/** A quick pointer drags the air along with it. */
function stir(e: PointerEvent): void {
  if (e.pointerType !== "mouse") return;
  const speed = Math.max(-42, Math.min(42, e.movementX));
  for (const b of bobs) if (b.seen && b.light) b.v -= speed * near(b, e, 190) * 0.62 * b.light;
}
/** A tap or a click blows everything light away from it. */
function blow(e: PointerEvent): void {
  for (const b of bobs) if (b.seen && b.light) b.v -= Math.sign(b.x - e.clientX || 1) * near(b, e, 340) * 170 * b.light;
}
let last = 0;
/** Scrolling shakes the line a little, and with it all that hangs there. */
function shake(): void {
  const by = scrollY - last;
  last = scrollY;
  if (Math.abs(by) < 400) for (const b of bobs) if (b.seen) rock(b, by * 0.05 * Math.sign(Math.sin(b.phase)), b.light ? 6 : Math.min(3.4, b.k / 5));
}
function place(b: Bob, r = b.el.getBoundingClientRect()): void {
  b.x = r.left + r.width / 2 + scrollX;
  b.y = r.top + r.height / 2 + scrollY;
}
const places = () => bobs.forEach((b) => b.seen && place(b));

let off = () => {};
function listen(): void {
  last = scrollY;
  const still = onCalm(() => {
    if (!isCalm()) return wake();
    cancelAnimationFrame(raf);
    raf = 0;
    for (const b of bobs) {
      b.a = b.v = 0;
      b.el.style.rotate = "";
    }
  });
  addEventListener("pointermove", stir, { passive: true });
  addEventListener("pointerdown", blow, { passive: true });
  addEventListener("scroll", shake, { passive: true });
  addEventListener("resize", places);
  off = () => {
    still();
    removeEventListener("pointermove", stir);
    removeEventListener("pointerdown", blow);
    removeEventListener("scroll", shake);
    removeEventListener("resize", places);
  };
}

export interface Swing {
  length?: number;
  start?: number;
  off?: boolean;
  light?: number;
}
/** Hangs an element up by the middle of its top edge. Gives back what takes it down again. */
export function hang(el: HTMLElement, { length = 1, start = 0, light = 0 }: Swing = {}): () => void {
  const bob: Bob = { el, a: isCalm() ? 0 : start, v: 0, k: 26 / length, phase: Math.random() * 6, seen: false, held: false, light, x: 0, y: 0 };
  el.style.transformOrigin = "50% 0";
  if (!bobs.size) listen();
  bobs.add(bob);
  const io = new IntersectionObserver(([e]) => {
    bob.seen = e.isIntersecting;
    if (!bob.seen) return;
    place(bob, e.boundingClientRect as DOMRect);
    wake();
  });
  io.observe(el);
  const over = (e: PointerEvent) => {
    if (e.pointerType === "mouse") bob.v += Math.max(-50, Math.min(50, e.movementX * 2.4));
    bob.held = true;
  };
  const out = (e: PointerEvent) => {
    bob.held = false;
    bob.v += Math.max(-40, Math.min(40, e.movementX * 2));
  };
  // What is light keeps moving under the pointer. A poster holds still, so that it can be looked at and clicked.
  if (!light) {
    el.addEventListener("pointerenter", over);
    el.addEventListener("pointerleave", out);
  }
  return () => {
    bobs.delete(bob);
    if (!bobs.size) off();
    io.disconnect();
    el.removeEventListener("pointerenter", over);
    el.removeEventListener("pointerleave", out);
  };
}

/** Lets an element swing around its top edge. Passing the pointer over it gives it a nudge. */
export function useSway<E extends HTMLElement>({ length, start, off, light }: Swing = {}) {
  const ref = useRef<E>(null);
  useEffect(() => (ref.current && !off ? hang(ref.current, { length, start, light }) : undefined), [length, start, off, light]);
  return ref;
}

/** Sideways rows: drag them with the mouse, and whatever hangs there swings along. */
export function useDragScroll<E extends HTMLElement>({ drift = 0 }: { drift?: number } = {}) {
  const ref = useRef<E>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let last = el.scrollLeft;
    let from: { x: number; left: number; id: number } | null = null;
    let moved = false;
    const scrolled = () => {
      const d = el.scrollLeft - last;
      last = el.scrollLeft;
      for (const b of bobs) if (b.seen && el.contains(b.el)) rock(b, Math.max(-22, Math.min(22, d * 0.9)), from ? 12 : 5);
      wake();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button) return;
      from = { x: e.clientX, left: el.scrollLeft, id: e.pointerId };
      moved = false;
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      if (!moved && Math.abs(e.clientX - from.x) > 6) {
        moved = true;
        el.setPointerCapture(from.id);
      }
      if (moved) el.scrollLeft = from.left - (e.clientX - from.x);
    };
    const up = () => (from = null);
    // A drag that ends over a poster must not open it.
    const click = (e: MouseEvent) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    };
    const drag = (e: DragEvent) => e.preventDefault();
    // As the page scrolls past, the row slides along its line.
    let page = scrollY;
    const passing = () => {
      const by = scrollY - page;
      page = scrollY;
      const r = el.getBoundingClientRect();
      if (!from && Math.abs(by) < 400 && r.bottom > 0 && r.top < innerHeight && !isCalm()) el.scrollLeft += by * drift;
    };
    if (drift) addEventListener("scroll", passing, { passive: true });
    el.addEventListener("scroll", scrolled, { passive: true });
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("click", click, true);
    el.addEventListener("dragstart", drag);
    return () => {
      removeEventListener("scroll", passing);
      el.removeEventListener("scroll", scrolled);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("dragstart", drag);
    };
  }, [drift]);
  return ref;
}
