"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { words, type Lang } from "./words";

export type { Lang };
const KEY = "chitro.lang";

const listeners = new Set<() => void>();
/** The saved choice, readable before the page has finished loading. */
export const savedLang = (): Lang => (localStorage.getItem(KEY) === "bn" ? "bn" : "en");
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};

interface LangValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Pick the text for the current language. Both versions sit side by side so neither is forgotten. */
  L: (en: string, bn: string) => string;
  /** Numbers in the current script: 12 becomes ১২ in Bangla. */
  N: (n: number | string) => string;
}

const Ctx = createContext<LangValue | null>(null);

/** With `fixed`, the address of the page decides the language, and the page itself is written in it. */
export function LangProvider({ children, fixed }: { children: ReactNode; fixed?: Lang }) {
  const saved = useSyncExternalStore(subscribe, savedLang, () => "en" as Lang);
  const lang = fixed ?? saved;
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(KEY, l);
    listeners.forEach((f) => f());
  }, []);
  const value = useMemo<LangValue>(
    () => ({
      setLang,
      ...words(lang),
    }),
    [lang, setLang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useLang must be used inside LangProvider");
  return v;
}
