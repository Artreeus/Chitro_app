"use client";
import { ArrowLeft, Captions, Clapperboard, House, LayoutTemplate, Palette, Plus, Search, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode, useSyncExternalStore } from "react";
import { useKeyStatus, useUsage } from "@/lib/cloudflare/store";
import { LangProvider, useLang } from "@/lib/i18n";
import { cleanUp, requestPersistence } from "@/lib/storage/db";
import { starter } from "@/lib/studio/starter";
import { Words } from "../site/Words";
import { Toasts, buttonClass, cx } from "../ui";
import { DropHere } from "./DropHere";
import { Line } from "./Line";
import { Logo } from "./Logo";
import { Finder, openFinder } from "./Finder";
import { Shortcuts, openShortcuts } from "./Shortcuts";
import { Tour } from "./Tour";

export const NAV = [
  { href: "/app", icon: House, en: "Home", bn: "হোম" },
  { href: "/templates", icon: LayoutTemplate, en: "Templates", bn: "টেমপ্লেট" },
  { href: "/themes", icon: Palette, en: "Themes", bn: "থিম" },
  { href: "/videos", icon: Clapperboard, en: "My videos", bn: "আমার ভিডিও" },
  { href: "/captions", icon: Captions, en: "Post kit", bn: "পোস্ট কিট" },
] as const;

const listenOnline = (f: () => void) => {
  window.addEventListener("online", f);
  window.addEventListener("offline", f);
  return () => {
    window.removeEventListener("online", f);
    window.removeEventListener("offline", f);
  };
};

function Neurons({ tight }: { tight: boolean }) {
  const { L, N } = useLang();
  const online = useSyncExternalStore(listenOnline, () => navigator.onLine, () => true);
  const { left, share } = useUsage();
  const { ready, checked } = useKeyStatus();
  if (!online)
    return (
      <span role="status" title={L("Everything except AI still works.", "AI ছাড়া বাকি সবই চলবে।")} className="mt-1 flex h-9 items-center px-2 text-[14.500px] whitespace-nowrap text-coral">
        {L("Offline", "অফলাইন")}
      </span>
    );
  // Until the answer is there its place is kept, so that nothing in the header moves.
  if (!ready)
    return (
      <Link href="/settings" className={cx(!checked && "invisible", "mt-1 h-9 items-center px-2 text-[14.500px] whitespace-nowrap text-mist underline decoration-line-2 decoration-2 underline-offset-[6px] transition-colors hover:text-fog hover:decoration-lime", tight ? "hidden" : "hidden xl:flex")}>
        {L("Add a free AI key", "ফ্রি AI কী দিন")}
      </Link>
    );
  const text = L(`${Math.round(left).toLocaleString("en-US")} free Neurons left today`, `আজ ${N(Math.round(left).toLocaleString("en-US"))} ফ্রি নিউরন বাকি`);
  return (
    <Link href="/settings" title={text} aria-label={text} className="mt-1 flex h-9 w-14 flex-col justify-center gap-1 max-sm:hidden">
      <span className="text-center text-[13px] leading-none text-mist tabular-nums">{N(Math.round(left).toLocaleString("en-US"))}</span>
      <span className="block h-[4px] overflow-hidden rounded-full bg-line">
        <span className={cx("block h-full rounded-full", share > 0.85 ? "bg-coral" : "bg-lime")} style={{ width: `${(1 - share) * 100}%` }} />
      </span>
    </Link>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { lang, setLang, L } = useLang();
  const path = usePathname();
  const router = useRouter();
  const [mac, setMac] = useState(false);
  const studio = path === "/studio";

  useEffect(() => {
    void requestPersistence();
    void cleanUp().catch(() => {});
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows
    setMac(/Mac|iPhone|iPad/.test(navigator.userAgent));
    const sw = navigator.serviceWorker;
    if (process.env.NODE_ENV === "production") {
      // Once the page has settled, the rest of the app is fetched too, so all of it opens without the internet.
      const t = setTimeout(() => void sw?.register("/sw.js").then(() => sw.ready).then((r) => r.active?.postMessage("warm")).catch(() => {}), 4000);
      return () => clearTimeout(t);
    }
    void sw?.getRegistrations().then((all) => all.forEach((r) => void r.unregister()));
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openFinder();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      if ((e.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) return;
      if (e.key === "?") openShortcuts();
      else if (e.key === "/") openFinder();
      else if (e.key.toLowerCase() === "n" && !studio) {
        starter.take();
        router.push("/studio?new=1");
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [router, studio]);

  // Written into the page itself. The words on it are dark, so it must never arrive later than they do.
  const tab = (on: boolean) => (on ? <span className="absolute inset-0 origin-top animate-[let-down_.32s_var(--ease-spring)] rounded-[0_0_14px_14px] bg-lime" /> : null);
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:bg-lime focus:px-4 focus:py-2 focus:text-ink">
        {L("Skip to content", "মূল অংশে যান")}
      </a>
      <header className="sticky top-0 z-40 h-(--head) bg-ink pt-5" style={{ viewTransitionName: "header" }}>
        <Line />
        <div className="flex h-[52px] items-start gap-3 px-4 sm:px-6 lg:gap-7 lg:px-9">
          <Link href="/app" aria-label={L("Chitro, home", "চিত্র, হোম")} className={cx(studio && "max-sm:hidden")}>
            <Logo />
          </Link>
          {studio ? (
            <Link href="/videos" aria-label={L("Back to my videos", "আমার ভিডিওতে ফিরুন")} className="mt-1 -ml-2 grid h-9 w-9 shrink-0 place-items-center text-mist sm:hidden">
              <ArrowLeft size={21} aria-hidden />
            </Link>
          ) : null}
          {studio ? null : (
            <nav aria-label={L("Main", "প্রধান")} className="flex max-lg:hidden">
              {NAV.map(({ href, en, bn }) => {
                const on = path === href;
                return (
                  <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cx("relative flex h-11 items-center px-4 text-[16px] whitespace-nowrap transition-colors", on ? "font-[650] text-ink" : "text-mist hover:text-fog")}>
                    {tab(on)}
                    <span className="relative">{L(en, bn)}</span>
                  </Link>
                );
              })}
            </nav>
          )}
          <div id="header-slot" className="min-w-0 flex-1" />
          <button type="button" onClick={openFinder} aria-label={L("Search everything", "সবকিছু খুঁজুন")} title={L("Search everything", "সবকিছু খুঁজুন")} className={cx("mt-1 flex h-9 cursor-pointer items-center gap-2 rounded-[4px_4px_12px_12px] px-2.5 text-[14.500px] text-mist transition-colors hover:bg-card-2 hover:text-fog xl:bg-card xl:pr-2", studio && "hidden")}>
            <Search size={17} aria-hidden />
            <span className="flex items-center gap-5 max-xl:hidden">
              {L("Search", "খুঁজুন")}
              <kbd className="font-mono text-[12px] text-moss">{mac ? "⌘K" : "Ctrl K"}</kbd>
            </span>
          </button>
          <Neurons tight={studio} />
          <button type="button" lang={lang === "en" ? "bn" : "en"} onClick={() => setLang(lang === "en" ? "bn" : "en")} title={lang === "en" ? "অ্যাপটি বাংলায় দেখুন" : "Use the app in English"} className={cx("mt-1 h-9 cursor-pointer rounded-[4px_4px_12px_12px] px-2.5 text-[15px] text-mist transition-colors hover:bg-card-2 hover:text-fog max-sm:px-1.5", studio && "hidden")}>
            {lang === "en" ? "বাংলা" : "English"}
          </button>
          <Link href="/settings" aria-label={L("Settings", "সেটিংস")} title={L("Settings", "সেটিংস")} aria-current={path === "/settings" ? "page" : undefined} className={cx("mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-[4px_4px_12px_12px] transition-colors", path === "/settings" ? "bg-card-2 text-lime" : "text-mist hover:bg-card-2 hover:text-fog", studio && "hidden")}>
            <Settings2 size={19} aria-hidden />
          </Link>
          {studio ? null : (
            <Link href="/studio?new=1" className={cx(buttonClass("primary"), "mt-0 h-11! rounded-[0_0_14px_14px]! max-lg:hidden")}>
              <Plus size={18} strokeWidth={2.6} aria-hidden /> {L("New video", "নতুন ভিডিও")}
            </Link>
          )}
        </div>
      </header>
      <main id="main" className={cx("min-w-0 flex-1", !studio && "max-lg:pb-24")}>
        {children}
      </main>
      {studio ? null : (
        <nav aria-label={L("Main", "প্রধান")} style={{ viewTransitionName: "dock" }} className="fixed inset-x-0 bottom-0 z-40 border-t-[5px] border-lime bg-ink pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div className="flex">
            {[NAV[0], NAV[1], { href: "/studio?new=1", icon: Plus, en: "New", bn: "নতুন" }, NAV[2], { ...NAV[3], en: "Videos", bn: "ভিডিও" }].map(({ href, icon: Icon, en, bn }) => {
              const on = path === href;
              const make = href.startsWith("/studio");
              return (
                <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cx("relative -mt-[5px] flex h-[62px] flex-1 flex-col items-center justify-center gap-0.5 text-[12px] whitespace-nowrap", on ? "font-[650] text-ink" : make ? "font-[650] text-lime" : "text-mist")}>
                  {tab(on)}
                  <Icon size={make ? 25 : 21} strokeWidth={make ? 3 : 2} aria-hidden className="relative" />
                  <span className="relative">{L(en, bn)}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
      <Finder />
      <Shortcuts />
      <Tour />
      {studio ? null : <DropHere />}
      <Toasts />
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <LangProvider>
      <Frame>{children}</Frame>
    </LangProvider>
  );
}

export function Page({ title, intro, actions, children }: { title: string; intro?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1480px] px-4 pt-8 pb-16 sm:px-6 lg:px-9 lg:pt-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h1 data-in="hang" data-now className="big text-[clamp(44px,6.4vw,92px)]"><Words text={title} /></h1>
          {intro ? <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-mist">{intro}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}
