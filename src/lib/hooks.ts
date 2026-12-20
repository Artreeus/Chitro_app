"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { loadImages } from "./images";
import type { ImageMap } from "./renderer/env";
import type { VideoProject } from "./schema";
import { db, imageIdsOf, type ProjectRow } from "./storage/db";

/** A clock that ticks once a second while the page is open. */
const subs = new Set<() => void>();
let handle: ReturnType<typeof setInterval> | null = null;
let now = 0;
function subscribe(f: () => void) {
  subs.add(f);
  now = Date.now();
  handle ??= setInterval(() => {
    now = Date.now();
    subs.forEach((s) => s());
  }, 1000);
  return () => {
    subs.delete(f);
    if (!subs.size && handle) {
      clearInterval(handle);
      handle = null;
    }
  };
}
export const useNow = () => useSyncExternalStore(subscribe, () => (now ||= Date.now()), () => 0);

/** Newest first, without the ones in the bin. */
export const useProjects = (): ProjectRow[] | undefined => useLiveQuery(() => db().projects.orderBy("updatedAt").reverse().filter((r) => !r.deletedAt).toArray(), []);
export const useBin = (): ProjectRow[] | undefined => useLiveQuery(() => db().projects.filter((r) => !!r.deletedAt).toArray(), []);

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (f) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", f);
      return () => m.removeEventListener("change", f);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
/** A value that waits until it has stopped changing for a moment. */
export function useSettled<T>(value: T, ms = 240): T {
  const [slow, setSlow] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setSlow(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return slow;
}

export function useBlobUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- an object URL is an external resource tied to this effect
    setUrl(u);
    return () => {
      URL.revokeObjectURL(u);
      setUrl(null);
    };
  }, [blob]);
  return url;
}

export function useIsClient(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

export function useCountdown(ms: number): { h: string; m: string; s: string } {
  return useMemo(() => {
    const t = Math.max(0, Math.floor(ms / 1000));
    const p = (n: number) => String(n).padStart(2, "0");
    return { h: p(Math.floor(t / 3600)), m: p(Math.floor(t / 60) % 60), s: p(t % 60) };
  }, [ms]);
}

/** Decoded pictures for a project, reloaded only when the set of pictures changes. */
export function useProjectImages(p: VideoProject | null): ImageMap | undefined {
  const key = p ? imageIdsOf(p).join() : "";
  const [state, setState] = useState<{ key: string; map: ImageMap }>();
  useEffect(() => {
    if (!key) return;
    let live = true;
    void loadImages(key.split(",")).then((map) => live && setState({ key, map }));
    return () => {
      live = false;
    };
  }, [key]);
  return key && state?.key === key ? state.map : undefined;
}
