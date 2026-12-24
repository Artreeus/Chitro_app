"use client";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { at, PAGES } from "@/lib/site";
import type { Lang } from "@/lib/words";

const KEY = "chitro.lang";

/** Someone who first arrives on the Bangla pages gets the app in Bangla too, unless they chose before. */
export function Remember({ lang }: { lang: Lang }) {
  useEffect(() => {
    try {
      if (lang === "bn" && !localStorage.getItem(KEY)) localStorage.setItem(KEY, "bn");
    } catch {
      // Storage may be blocked. The page works without it.
    }
  }, [lang]);
  return null;
}

/** On a phone the pages of the site hang from the line when you ask for them. */
export function PhoneMenu({ lang, name, links }: { lang: Lang; name: string; links: [string, string][] }) {
  const here = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const on = open === here;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return;
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(null);
    };
    addEventListener("pointerdown", away);
    addEventListener("keydown", away);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", away);
    };
  }, [on]);
  return (
    <div ref={box} className="max-[374px]:ml-auto md:hidden">
      <button type="button" aria-expanded={on} aria-label={name} onClick={() => setOpen(on ? null : here)} className="mt-0.5 mr-2 grid h-11 w-11 cursor-pointer place-items-center text-fog">
        {on ? <X size={23} aria-hidden /> : <Menu size={23} aria-hidden />}
      </button>
      {on ? (
        <nav aria-label={name} className="absolute inset-x-0 top-(--head) origin-top animate-[let-down_.32s_var(--ease-spring)] rounded-b-[22px] bg-ink px-4 pt-1 pb-5 shadow-2xl shadow-black/60 sm:px-6">
          {links.map(([href, text]) => (
            <Link key={href} prefetch={false} href={href} onClick={() => setOpen(null)} aria-current={href === here ? "page" : undefined} className="big block border-b-2 border-line py-3.5 text-[30px] last:border-0 aria-[current]:text-lime">{text}</Link>
          ))}
          {/* On the narrowest phones the header has no room for it. */}
          <SwitchLang lang={lang} className="big block border-t-2 border-line pt-4 text-[24px] text-mist min-[375px]:hidden" />
        </nav>
      ) : null}
    </div>
  );
}

/** Leads to the same page in the other language. */
export function SwitchLang({ lang, className }: { lang: Lang; className: string }) {
  const here = usePathname();
  const other: Lang = lang === "en" ? "bn" : "en";
  const page = PAGES.find((p) => at(lang, p) === here) ?? "/";
  return (
    <a
      href={at(other, page)}
      lang={other}
      hrefLang={other}
      onClick={() => {
        try {
          localStorage.setItem(KEY, other);
        } catch {}
      }}
      className={className}
    >
      {other === "bn" ? "বাংলা" : "English"}
    </a>
  );
}
