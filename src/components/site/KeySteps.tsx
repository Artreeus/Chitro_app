import { ExternalLink } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CF } from "@/lib/site";
import { words, type Lang } from "@/lib/words";
import { buttonClass, cx } from "../ui/classes";
import { KeyDrawing, type KeyArt } from "./KeyDrawings";
import { Words } from "./Words";

/** A button's name on Cloudflare's page. Always in English, as it is written there. */
const B = ({ children }: { children: ReactNode }) => <b lang="en" className="font-[650] text-fog">{children}</b>;
const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className={cx(buttonClass("soft"), "mt-4 flex w-fit")} href={href} target="_blank" rel="noreferrer">
    {children} <ExternalLink size={15} aria-hidden />
  </a>
);

/** From no account to a working key. The guide shows it with drawings, Settings without. */
export function KeySteps({ lang, small }: { lang: Lang; small?: boolean }) {
  const { L, N } = words(lang);
  const steps: { title: string; body: ReactNode; art?: KeyArt }[] = [
    {
      title: L("Make a free Cloudflare account", "একটি ফ্রি Cloudflare অ্যাকাউন্ট খুলুন"),
      body: (
        <>
          <p>{L("An email address and a password are enough. Stay on the Free plan. Already have an account? Go to the next step.", "ইমেইল আর পাসওয়ার্ড দিলেই হয়। Free প্ল্যানেই থাকুন। অ্যাকাউন্ট থাকলে পরের ধাপে যান।")}</p>
          <Out href={CF.signUp}>{L("Sign up at Cloudflare", "Cloudflare-এ সাইন আপ")}</Out>
        </>
      ),
    },
    {
      title: L("Open Workers AI", "Workers AI পাতা খুলুন"),
      body: (
        <>
          <p>{lang === "bn" ? <>নিচের বোতামে সরাসরি পাতাটি খোলে। সেখানে <B>Use REST API</B> চাপুন।</> : <>The button below goes straight to the right page. There, choose <B>Use REST API</B>.</>}</p>
          <Out href={CF.workersAi}>{L("Open Workers AI", "Workers AI খুলুন")}</Out>
        </>
      ),
      art: "rest",
    },
    {
      title: L("Create the token and copy it", "টোকেন তৈরি করে কপি করুন"),
      body:
        lang === "bn" ? (
          <p><B>Create a Workers AI API Token</B> চাপুন। একটি ফর্ম খুলবে, যাতে দরকারি সব আগে থেকেই ঠিক করা। কিছু বদলাতে হবে না। <B>Create API Token</B> চাপুন, তারপর <B>Copy API Token</B>। পাতাটি এখনই বন্ধ করবেন না।</p>
        ) : (
          <p>Choose <B>Create a Workers AI API Token</B>. A form opens with everything already filled in, so there is nothing to change. Press <B>Create API Token</B>, then <B>Copy API Token</B>. Leave the page open for the next step.</p>
        ),
      art: "token",
    },
    {
      title: L("Copy the Account ID", "Account ID কপি করুন"),
      body:
        lang === "bn" ? (
          <p>একই পাতায় <B>Get Account ID</B> অংশে আছে। ৩২টি অক্ষর ও সংখ্যা, দেখতে এলোমেলো।</p>
        ) : (
          <p>It is on the same page, under <B>Get Account ID</B>: 32 letters and digits in no obvious order.</p>
        ),
      art: "account",
    },
    {
      title: L("Paste both into Chitro", "দুটিই চিত্রে পেস্ট করুন"),
      body: small ? (
        <p>{L("Paste them into the box below, in any order. Chitro tells them apart, checks them, and saves them.", "নিচের ঘরে যেকোনো ক্রমে পেস্ট করুন। কোনটি কী, চিত্র নিজেই বুঝে নেয়, পরীক্ষা করে, তারপর সেভ করে।")}</p>
      ) : (
        <>
          <p>{L("Open Settings, paste them under Cloudflare key and press Test and save. The test costs nothing. A green line with your account name means that it works.", "সেটিংসে গিয়ে Cloudflare কী অংশে পেস্ট করুন, তারপর “পরীক্ষা করে সেভ করুন” চাপুন। পরীক্ষায় কোনো খরচ নেই। সবুজ লাইনে অ্যাকাউন্টের নাম দেখলেই বুঝবেন কাজ হয়েছে।")}</p>
          <Link prefetch={false} className={cx(buttonClass("primary"), "mt-4")} href="/settings#key">{L("Open Settings", "সেটিংস খুলুন")}</Link>
        </>
      ),
      art: "paste",
    },
  ];
  return (
    <ol className={small ? "space-y-5" : "space-y-16"}>
      {steps.map((s, i) => (
        <li key={s.title} className={small ? "flex gap-4" : "grid gap-x-12 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(0,460px)]"}>
          {small ? (
            <>
              <span aria-hidden className="big w-7 shrink-0 text-[30px] text-lime">{N(i + 1)}</span>
              <div className="text-[15.500px] leading-relaxed text-mist">
                <h3 className="font-[650] text-fog">{s.title}</h3>
                {s.body}
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <h3 data-in="hang" className="big flex gap-4 text-[clamp(28px,3vw,40px)]"><span aria-hidden className="hang text-lime">{N(i + 1)}</span><span><Words text={s.title} from={1} /></span></h3>
                <div className="mt-4 max-w-[56ch] text-[17px] leading-relaxed text-mist">{s.body}</div>
              </div>
              {s.art ? <KeyDrawing art={s.art} lang={lang} /> : null}
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
