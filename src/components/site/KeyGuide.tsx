import type { ReactNode } from "react";
import { DAILY_FREE_NEURONS } from "@/lib/cloudflare/models";
import { CF, at, url } from "@/lib/site";
import { words, type Lang } from "@/lib/words";
import { JsonLd } from "./JsonLd";
import { KeySteps } from "./KeySteps";
import { Words } from "./Words";

const A = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className="text-fog underline decoration-line-2 decoration-2 underline-offset-[5px] hover:decoration-lime" {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>;

export const keyMeta = {
  en: { title: "Get a free Cloudflare Workers AI key, step by step | Chitro", description: "How to create a free Cloudflare Workers AI API token, find your Account ID, and use both in Chitro. Five short steps with drawings, plus what to do when it fails." },
  bn: { title: "ফ্রি Cloudflare Workers AI কী নেওয়ার নিয়ম, ধাপে ধাপে | চিত্র", description: "ফ্রি Cloudflare Workers AI টোকেন তৈরি, Account ID খুঁজে পাওয়া এবং চিত্রে বসানোর নিয়ম। ছবিসহ ছোট পাঁচটি ধাপ, আর কাজ না হলে কী করবেন।" },
};

export function KeyGuide({ lang }: { lang: Lang }) {
  const { L, N } = words(lang);
  const n = N(DAILY_FREE_NEURONS.toLocaleString("en-US"));
  const fixes: [string, ReactNode][] = [
    [L("“Cloudflare rejected this key”", "“Cloudflare এই কী গ্রহণ করেনি”"), L("Part of the token was probably left out while copying. Copy it again, or create a new one: the old one can be deleted later.", "সম্ভবত কপি করার সময় টোকেনের কিছু অংশ বাদ পড়েছে। আবার কপি করুন, অথবা নতুন একটি তৈরি করুন। পুরোনোটি পরে মুছে দিলেই চলবে।")],
    [L("“It has no Workers AI permission”", "“Workers AI অনুমতি নেই”"), <>{L("The token was made by hand, without the ready form. It needs both Workers AI Read and Workers AI Edit, for the same account as your Account ID. Making a new one with step 3 is quicker than repairing it.", "টোকেনটি তৈরি ফর্ম ছাড়া হাতে বানানো। তাতে Workers AI Read ও Workers AI Edit দুটিই লাগবে, আপনার Account ID-র সেই একই অ্যাকাউন্টে। ঠিক করার চেয়ে ৩ নম্বর ধাপে নতুন একটি বানানো সহজ।")}</>],
    [L("“Today's free 10,000 Neurons are used up”", "“আজকের ফ্রি ১০,০০০ নিউরন শেষ”"), L("Everything works again at 00:00 UTC, which is 6 in the morning in Bangladesh. Until then use Instant storyboard, or ask any AI chat with the ready prompt. Neither needs the key.", "ভোর ৬টায় (বাংলাদেশ সময়) আবার সব চলবে। ততক্ষণ ঝটপট স্টোরিবোর্ড ব্যবহার করুন, অথবা তৈরি প্রম্পট দিয়ে যেকোনো AI চ্যাটকে জিজ্ঞেস করুন। কোনোটিতেই কী লাগে না।")],
    [L("“Too many wrong keys”", "“অনেকবার ভুল কী দেওয়া হয়েছে”"), L("Chitro stops after eight wrong keys, so nobody can use it to try out stolen ones. Wait about a minute, then paste the right one.", "আটবার ভুল কী দিলে চিত্র থেমে যায়, যাতে চুরি করা কী পরীক্ষা করতে কেউ এটি ব্যবহার করতে না পারে। মিনিটখানেক অপেক্ষা করে সঠিকটি দিন।")],
  ];
  const h2 = "big text-[clamp(34px,4.6vw,64px)]";
  return (
    <article className="mx-auto max-w-[1180px] px-4 pt-10 pb-24 sm:px-6 lg:px-9 lg:pt-16">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "TechArticle", headline: keyMeta[lang].title, description: keyMeta[lang].description, inLanguage: lang, mainEntityOfPage: url(at(lang, "/guide/cloudflare-key")), image: url(`/og/${lang}.jpg`) },
        { "@type": "BreadcrumbList", itemListElement: [[L("Chitro", "চিত্র"), "/"], [L("Guide", "গাইড"), "/guide"], [L("Free AI key", "ফ্রি AI কী"), "/guide/cloudflare-key"]].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(at(lang, p as "/")) })) },
      ] }} />
      <p className="text-[16px]"><A href={at(lang, "/guide")}>{L("Guide", "গাইড")}</A></p>
      <h1 data-in="hang" data-now className="big mt-3 max-w-[16ch] text-[clamp(46px,8vw,118px)]"><Words text={L("Get your free Cloudflare AI key", "আপনার ফ্রি Cloudflare AI কী নিন")} /></h1>
      <div className="mt-6 max-w-[64ch] space-y-4 text-[18px] leading-relaxed text-mist">
        <p>{L("Chitro works without a key. With one, Cloudflare's AI listens to your voice, times every word and designs the scenes for you. It takes about five minutes to set up, once.", "কী ছাড়াও চিত্র চলে। কী থাকলে Cloudflare-এর AI আপনার কণ্ঠ শোনে, প্রতিটি শব্দের সময় মেলায় আর দৃশ্যগুলো সাজিয়ে দেয়। একবার করে নিলেই হলো, মিনিট পাঁচেক লাগে।")}</p>
        <p>{L(`Cloudflare gives every free account ${n} Neurons a day. Neurons are its unit for AI work. That is enough for roughly 15 one-minute videos in English, or 10 in Bangla.`, `Cloudflare প্রতিটি ফ্রি অ্যাকাউন্টে দিনে ${n} নিউরন দেয়। নিউরন হলো AI কাজের একক। এতে দিনে এক মিনিটের প্রায় ১০টি বাংলা বা ১৫টি ইংরেজি ভিডিও হয়।`)}</p>
      </div>

      <div className="mt-20"><KeySteps lang={lang} /></div>

      <section className="mt-28">
        <h2 data-in="hang" className={h2}><Words text={L("If it does not work", "কাজ না হলে")} /></h2>
        <dl className="mt-8 divide-y-2 divide-line">
          {fixes.map(([q, a]) => (
            <div key={q} className="grid gap-x-12 gap-y-2 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
              <dt className="text-[19px] font-[620]">{q}</dt>
              <dd className="max-w-[62ch] text-[17px] leading-relaxed text-mist">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-24 grid gap-x-16 gap-y-12 md:grid-cols-2">
        <div>
          <h2 data-in="hang" className={h2}><Words text={L("Will it ever cost money?", "কখনো টাকা লাগবে?")} /></h2>
          <div className="mt-5 space-y-4 text-[17px] leading-relaxed text-mist">
            <p>{L("Not on the Free plan. When the daily amount is used up, Cloudflare refuses more AI work until the next day instead of sending a bill.", "Free প্ল্যানে নয়। দিনের পরিমাণ শেষ হলে Cloudflare বিল পাঠায় না, পরের দিন পর্যন্ত AI-এর কাজ বন্ধ রাখে।")}</p>
            <p>{L("If you use the Workers Paid plan for something else, keep the free lock in Settings switched on. Chitro then refuses any request that could go past the free amount.", "অন্য কাজে Workers Paid প্ল্যান নিয়ে থাকলে সেটিংসে ফ্রি লক চালু রাখুন। তাহলে ফ্রি সীমা ছাড়াতে পারে এমন কোনো অনুরোধ চিত্র পাঠায় না।")} <A href={CF.pricing}>{L("Cloudflare's own price page", "Cloudflare-এর দামের পাতা")}</A></p>
          </div>
        </div>
        <div>
          <h2 data-in="hang" className={h2}><Words text={L("Keep the token private", "টোকেন গোপন রাখুন")} /></h2>
          <div className="mt-5 space-y-4 text-[17px] leading-relaxed text-mist">
            <p>{L("Anyone who has it can use up your free amount. Do not post it, and do not send it to anyone who says they will help you.", "যার হাতে টোকেন, সে আপনার ফ্রি সীমা খরচ করতে পারে। কোথাও পোস্ট করবেন না, সাহায্য করবে বললেও কাউকে পাঠাবেন না।")}</p>
            <p>{L("Chitro keeps it in this browser and sends it only to Cloudflare, through the server that runs Chitro. Nothing is written down there. To cancel a token, delete it on", "চিত্র এটি এই ব্রাউজারেই রাখে এবং শুধু Cloudflare-এ পাঠায়, যে সার্ভারে চিত্র চলে তার মাধ্যমে। সেখানে কিছু লিখে রাখা হয় না। টোকেন বাতিল করতে মুছে দিন")} <A href={CF.tokens}>{L("your API tokens page", "আপনার API tokens পাতা থেকে")}</A>{L(".", "।")}</p>
          </div>
        </div>
      </section>

      <section className="mt-24">
        <h2 data-in="hang" className={h2}><Words text={L("Running Chitro on your own computer?", "নিজের কম্পিউটারে চিত্র চালান?")} /></h2>
        <p className="mt-5 max-w-[64ch] text-[17px] leading-relaxed text-mist">{lang === "bn" ? <>তাহলে কী ব্রাউজারে না রাখলেও চলে। প্রজেক্টের ফোল্ডারে <code className="font-mono text-[15px] text-fog">.env.example</code> ফাইলটির একটি কপি করে নাম দিন <code className="font-mono text-[15px] text-fog">.env.local</code>, নিচের দুই লাইন পূরণ করুন, তারপর চিত্র আবার চালু করুন।</> : <>Then the key never has to enter the browser. In the project folder, copy <code className="font-mono text-[15px] text-fog">.env.example</code> to <code className="font-mono text-[15px] text-fog">.env.local</code>, fill in these two lines, and start Chitro again.</>}</p>
        <pre className="mt-5 w-fit max-w-full overflow-x-auto rounded-[4px_4px_16px_16px] bg-ink-deep px-5 py-4 font-mono text-[14px] leading-relaxed text-mist">{`CLOUDFLARE_API_TOKEN=${L("your token", "আপনার টোকেন")}\nCLOUDFLARE_ACCOUNT_ID=${L("your account id", "আপনার Account ID")}`}</pre>
      </section>

      <p className="mt-20 max-w-[70ch] text-[15px] leading-relaxed text-moss">{L("The steps follow", "ধাপগুলো নেওয়া হয়েছে")} <A href={CF.docs}>{L("Cloudflare's own instructions", "Cloudflare-এর নিজস্ব নির্দেশনা থেকে")}</A>{L(", last checked on 24 December 2026. Cloudflare sometimes moves its buttons around.", "। সর্বশেষ মিলিয়ে দেখা হয়েছে ২৪ ডিসেম্বর ২০২৬। Cloudflare মাঝে মাঝে বোতামের জায়গা বদলায়।")}</p>
    </article>
  );
}
