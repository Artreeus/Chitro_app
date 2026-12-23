"use client";
import { useSyncExternalStore } from "react";
import { KEY, MARK } from "./calmFirst";

/**
 * Whether things should stand still: because the device asks for less movement, or because someone
 * pressed "Stop the movement". Everything that moves by itself asks here.
 */
const subs = new Set<() => void>();

const asked = () => matchMedia("(prefers-reduced-motion: reduce)");
export const isCalm = (): boolean => asked().matches || document.documentElement.hasAttribute(MARK);

export function setCalm(on: boolean): void {
  document.documentElement.toggleAttribute(MARK, on);
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Storage may be blocked. Then the choice holds for this page only.
  }
  subs.forEach((f) => f());
}

export function onCalm(f: () => void): () => void {
  const m = asked();
  subs.add(f);
  m.addEventListener("change", f);
  return () => {
    subs.delete(f);
    m.removeEventListener("change", f);
  };
}
export const useCalm = (): boolean => useSyncExternalStore(onCalm, isCalm, () => false);
/** The device's own wish cannot be overruled from a page, so then there is no button for it. */
export const useAsked = (): boolean => useSyncExternalStore(onCalm, () => asked().matches, () => false);
