import localFont from "next/font/local";
import Link from "next/link";
import type { ReactNode } from "react";
import { LangProvider } from "@/lib/i18n";
import { at } from "@/lib/site";
import { words, type Lang } from "@/lib/words";
import { Logo, Name } from "../shell/Logo";
import { buttonClass, cx } from "../ui/classes";
import { CALM_FIRST } from "@/lib/ui/calmFirst";
import { Motion, StandStill } from "./Motion";
import { PhoneMenu, Remember, SwitchLang } from "./Remember";
import "../../app/globals.css";

/**
 * The same typeface that globals.css uses everywhere. Named here too, its file is asked for together
 * with the page: the great headline starts to move at once, and should not do that in another face.
 */
const latin = localFont({
  src: "../../../node_modules/@fontsource-variable/anek-bangla/files/anek-bangla-latin-standard-normal.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-first",
  adjustFontFallback: false,
  declarations: [
    { prop: "font-stretch", value: "75% 125%" },
    { prop: "unicode-range", value: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD" },
  ],
});

/** The public pages: landing page and guide. Each address is written out in one language. */
export function SiteHtml({ lang, font, children }: { lang: Lang; font?: string; children: ReactNode }) {
  const { L } = words(lang);
  const pages: [string, string][] = [["/templates", L("Templates", "টেমপ্লেট")], ["/themes", L("Themes", "থিম")], [at(lang, "/guide"), L("Guide", "গাইড")], [at(lang, "/guide/cloudflare-key"), L("Free AI key", "ফ্রি AI কী")]];
  const link = "flex h-11 items-center px-4 text-[16px] whitespace-nowrap text-mist transition-colors hover:text-fog max-md:hidden";
  return (
    <html lang={lang} className={cx(latin.variable, font)} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: CALM_FIRST }} />
        <LangProvider fixed={lang}>
          <Remember lang={lang} />
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:bg-lime focus:px-4 focus:py-2 focus:text-ink">
            {L("Skip to content", "মূল অংশে যান")}
          </a>
          <header className="sticky top-0 z-40 h-(--head) bg-ink pt-5">
            <div className="h-[6px] origin-left animate-[draw-line_.9s_var(--ease-soft)] bg-lime" />
            <div className="flex h-[52px] items-start px-4 sm:px-6 lg:px-9">
              <Link href={at(lang, "/")} aria-label={L("Chitro, start page", "চিত্র, প্রথম পাতা")} className="mr-3 lg:mr-6"><Logo /></Link>
              <nav aria-label={L("Site", "সাইট")} className="flex">
                {pages.map(([href, text], i) => <Link key={href} prefetch={href.includes("guide") ? undefined : false} href={href} className={cx(link, i === 3 && "max-lg:hidden")}>{text}</Link>)}
              </nav>
              <SwitchLang lang={lang} className="mt-1 mr-3 ml-auto flex h-9 items-center rounded-[4px_4px_12px_12px] px-2.5 text-[15px] text-mist transition-colors hover:bg-card-2 hover:text-fog max-md:mr-1 max-[374px]:hidden" />
              <PhoneMenu lang={lang} name={L("Menu", "মেনু")} links={pages} />
              <Link prefetch={false} href="/app" className={cx(buttonClass("primary"), "h-11! rounded-[0_0_14px_14px]!")}>{L("Open the studio", "স্টুডিও খুলুন")}</Link>
            </div>
          </header>
          <main id="main">{children}</main>
          <Footer lang={lang} />
          <Motion />
        </LangProvider>
      </body>
    </html>
  );
}

function Footer({ lang }: { lang: Lang }) {
  const { L } = words(lang);
  const groups: [string, [string, string][]][] = [
    [L("Make", "বানান"), [["/app", L("Studio", "স্টুডিও")], ["/templates", L("Templates", "টেমপ্লেট")], ["/themes", L("Themes", "থিম")]]],
    [L("Learn", "শিখুন"), [[at(lang, "/guide"), L("How to use Chitro", "চিত্র ব্যবহারের নিয়ম")], [at(lang, "/guide/cloudflare-key"), L("Get a free Cloudflare AI key", "ফ্রি Cloudflare AI কী নিন")]]],
  ];
  return (
    <footer className="border-t-[12px] border-line-2 bg-ink-deep">
      <div className="mx-auto grid max-w-[1480px] gap-x-16 gap-y-10 px-4 pt-0 pb-14 sm:px-6 md:grid-cols-[minmax(0,1.6fr)_auto_auto] lg:px-9">
        <div>
          <Name line={12} className="text-line-2" />
          <p className="mt-7 max-w-[44ch] text-[16px] leading-relaxed text-moss">{L("Chitro means picture in Bangla. The name hangs from a line, like every Bangla word, and so does everything here.", "চিত্র মানে ছবি। প্রতিটি বাংলা শব্দের মতো নামটিও মাত্রা থেকে ঝোলে, এখানকার বাকি সবকিছুও তাই।")}</p>
          <StandStill lang={lang} className="mt-5 cursor-pointer text-[16px] text-fog underline decoration-line-2 decoration-2 underline-offset-[6px] hover:decoration-lime" />
        </div>
        {groups.map(([title, links]) => (
          <nav key={title} aria-label={title} className="pt-9">
            <p className="text-[14px] text-moss">{title}</p>
            <ul className="mt-3 space-y-2.5">
              {links.map(([href, text]) => (
                <li key={href}><a href={href} className="text-[17px] text-fog underline decoration-line-2 decoration-2 underline-offset-[6px] hover:decoration-lime">{text}</a></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
