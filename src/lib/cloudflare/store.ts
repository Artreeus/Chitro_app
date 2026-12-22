"use client";
import { useSyncExternalStore } from "react";
import type { CaptionStyle } from "../schema";
import { DAILY_FREE_NEURONS, DEFAULT_LLM, type WhisperKey } from "./models";

/** A tiny persisted store. All of it stays in this browser. */
function persisted<T extends object>(key: string, initial: T, revive: (v: T) => T = (v) => v) {
  let value: T | null = null;
  const subs = new Set<() => void>();
  const load = (): T => {
    if (value) return value;
    if (typeof window === "undefined") return initial;
    try {
      value = revive({ ...initial, ...(JSON.parse(localStorage.getItem(key) ?? "{}") as Partial<T>) });
    } catch {
      value = initial;
    }
    return value;
  };
  if (typeof window !== "undefined")
    window.addEventListener("storage", (e) => {
      if (e.key !== key) return;
      value = null;
      subs.forEach((f) => f());
    });
  const api = {
    get: load,
    set(patch: Partial<T>) {
      value = { ...load(), ...patch };
      localStorage.setItem(key, JSON.stringify(value));
      subs.forEach((f) => f());
    },
    subscribe(f: () => void) {
      subs.add(f);
      return () => subs.delete(f);
    },
  };
  return { ...api, use: () => useSyncExternalStore(api.subscribe, api.get, () => initial) };
}

/* -------------------------------------------------------------- settings */

export interface StudioSettings {
  token: string;
  accountId: string;
  accountName: string;
  whisper: WhisperKey;
  llm: string;
  /** Refuse any call that could go past the free daily allowance. */
  freeLock: boolean;
  handle: string;
  accent: string;
  /** The logo and caption style that every new video starts with. */
  logoId: string | null;
  captionStyle: CaptionStyle;
  lastTested: number;
}
export const settings = persisted<StudioSettings>("chitro.settings", {
  token: "", accountId: "", accountName: "", whisper: "turbo", llm: DEFAULT_LLM, freeLock: true, handle: "", accent: "", logoId: null, captionStyle: "karaoke", lastTested: 0,
});
export const useSettings = settings.use;

/* ----------------------------------------------------------------- usage */

export type UsageKind = "voice" | "scenes" | "caption" | "image";
export interface UsageEntry {
  at: number;
  kind: UsageKind;
  neurons: number;
}
interface UsageDay {
  day: string;
  used: number;
  log: UsageEntry[];
  history: { day: string; used: number }[];
}

/** Cloudflare counts days in UTC. In Bangladesh the count resets at 6:00 in the morning. */
export const utcDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
export const msToReset = (now = Date.now()) => {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - now;
};

const roll = (v: UsageDay): UsageDay => {
  const day = utcDay();
  if (v.day === day) return v;
  const history = v.day && v.used > 0 ? [...v.history, { day: v.day, used: Math.round(v.used) }].slice(-14) : v.history;
  return { day, used: 0, log: [], history };
};
export const usage = persisted<UsageDay>("chitro.usage", { day: "", used: 0, log: [], history: [] }, roll);

export function useUsage() {
  const u = usage.use();
  const used = u.day === "" || u.day === utcDay() ? u.used : 0;
  return { used, left: Math.max(0, DAILY_FREE_NEURONS - used), share: Math.min(1, used / DAILY_FREE_NEURONS), log: u.log, history: u.history };
}

export function recordUsage(kind: UsageKind, neurons: number): void {
  const u = roll(usage.get());
  usage.set({ ...u, used: u.used + neurons, log: [...u.log, { at: Date.now(), kind, neurons }].slice(-200) });
}
export const neuronsLeft = () => Math.max(0, DAILY_FREE_NEURONS - roll(usage.get()).used);
/** Cloudflare says the day is spent, whatever our own estimate was. */
export const markSpent = () => {
  const u = roll(usage.get());
  usage.set({ ...u, used: Math.max(u.used, DAILY_FREE_NEURONS) });
};

/* ---------------------------------------------- does .env.local have a key? */

interface EnvStatus {
  checked: boolean;
  hasKey: boolean;
  hint: string;
}
let env: EnvStatus = { checked: false, hasKey: false, hint: "" };
const envSubs = new Set<() => void>();
let asked = false;
function askEnv(): void {
  if (asked) return;
  asked = true;
  fetch("/api/cloudflare/status")
    .then((r) => r.json())
    .then((d: { hasKey: boolean; hint: string }) => {
      env = { checked: true, hasKey: !!d.hasKey, hint: d.hint ?? "" };
      envSubs.forEach((f) => f());
    })
    .catch(() => {
      asked = false;
    });
}
export function useKeyStatus(): { ready: boolean; source: "browser" | "env" | null; checked: boolean; hint: string } {
  const s = settings.use();
  const e = useSyncExternalStore(
    (f) => {
      askEnv();
      envSubs.add(f);
      return () => envSubs.delete(f);
    },
    () => env,
    () => env,
  );
  const own = !!(s.token && s.accountId);
  return { ready: own || e.hasKey, source: own ? "browser" : e.hasKey ? "env" : null, checked: own || e.checked, hint: e.hint };
}
export const hasKey = () => !!(settings.get().token && settings.get().accountId) || env.hasKey;
