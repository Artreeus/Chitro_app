import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { at, url } from "@/lib/site";
import { words, type Lang } from "@/lib/words";
import { buttonClass, cx } from "../ui/classes";
import { Contents } from "./Contents";
import { JsonLd } from "./JsonLd";
import { Words } from "./Words";

const A = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} className="text-fog underline decoration-line-2 decoration-2 underline-offset-[5px] hover:decoration-lime">{children}</a>;
const B = ({ children }: { children: ReactNode }) => <b className="font-[650] text-fog">{children}</b>;

export const guideMeta = {
  en: { title: "How to make a motion graphics video with Chitro | Guide", description: "From one sentence to a finished video: using your own voice, letting AI design the scenes, editing, interactive videos, and posting to Reels, Shorts and TikTok." },
  bn: { title: "চিত্র দিয়ে মোশন গ্রাফিক্স ভিডিও বানানোর নিয়ম | গাইড", description: "একটি বাক্য থেকে সম্পূর্ণ ভিডিও: নিজের কণ্ঠ, AI দিয়ে দৃশ্য সাজানো, এডিট, ইন্টার‍্যাক্টিভ ভিডিও, আর Reels, Shorts ও TikTok-এ পোস্ট করার নিয়ম।" },
};

export function Guide({ lang }: { lang: Lang }) {
  const { L, N } = words(lang);
  const parts: { id: string; title: string; body: ReactNode }[] = [
    {
      id: "first",
      title: L("Your first video, in a minute", "এক মিনিটে প্রথম ভিডিও"),
      body: lang === "bn" ? (
        <>
          <p><A href="/app">স্টুডিও</A> খুলে একটি বাক্য লিখুন। নিচের পোস্টারগুলোতে আপনার কথাই নানা রূপে চলতে দেখবেন।</p>
          <p>যেটি ভালো লাগে তাতে ক্লিক করুন, অথবা <B>ভিডিওটি বানান</B> চাপুন। তৈরি ভিডিওটি সঙ্গে সঙ্গে সামনে আসবে, চালিয়ে দেখুন।</p>
          <p>কিছু বদলাতে <B>এডিট করুন</B> চাপুন, তারপর ছবির মধ্যেই লেখার ওপর ক্লিক করুন। শেষে <B>ডাউনলোড</B>, তারপর <B>ভিডিও ফাইল তৈরি করুন</B>। কোনো অ্যাকাউন্ট বা কী লাগে না।</p>
        </>
      ) : (
        <>
          <p>Open <A href="/app">the studio</A> and type a sentence. The posters below it show your own words in different styles.</p>
          <p>Click the one you like, or press <B>Make this video</B>. The finished video appears at once. Press play to watch it.</p>
          <p>To change something, press <B>Edit it</B> and click the words right in the picture. Then press <B>Download</B> and <B>Make the video file</B>. None of this needs an account or a key.</p>
        </>
      ),
    },
    {
      id: "voice",
      title: L("With your own voice", "নিজের কণ্ঠ দিয়ে"),
      body: lang === "bn" ? (
        <>
          <p><B>নতুন ভিডিও</B> চেপে আপনি যা বলবেন ঠিক তা-ই লিখুন। ক্যাপশনে এই লেখাই হুবহু আসে, তাই বানান ঠিক থাকলে ক্যাপশনও ঠিক থাকবে।</p>
          <p><B>কণ্ঠ রেকর্ড করুন</B> চাপলে লেখাটি পর্দায় ধীরে ধীরে উঠতে থাকে, দেখে দেখে পড়তে পারেন। ফোনে রেকর্ড করা থাকলে MP3, WAV বা M4A ফাইলও দেওয়া যায়, ২০ মিনিট পর্যন্ত।</p>
          <p>ভালো শব্দের জন্য ছোট ঘরে বসুন, ফ্যান বন্ধ রাখুন, মাইক মুখ থেকে এক বিঘত দূরে ধরুন। শুরু আর শেষে এক সেকেন্ড চুপ থাকুন।</p>
        </>
      ) : (
        <>
          <p>Press <B>New video</B> and write exactly what you will say. Captions use this text letter for letter, so if it is spelled right here, it is right in the video.</p>
          <p>With <B>Record my voice</B> the script scrolls up the screen while you read. If you recorded on your phone, add the MP3, WAV or M4A file instead, up to 20 minutes long.</p>
          <p>For clear sound, sit in a small room, switch off the fan, and keep the microphone a hand&apos;s width from your mouth. Stay silent for a second at the start and the end.</p>
        </>
      ),
    },
    {
      id: "scenes",
      title: L("Three ways to get your scenes", "দৃশ্য সাজানোর তিন উপায়"),
      body: lang === "bn" ? (
        <>
        <p><B>আমার ভিডিও বানান</B> চাপলে চিত্র নিজেই সবচেয়ে ভালো উপায়টি নেয়: কী থাকলে AI, না থাকলে ঝটপট। অন্যগুলো পাবেন লুক ধাপের <B>অন্যভাবে বানাতে চাইলে</B> অংশে।</p>
        <dl className="space-y-5">
          <div><dt className="text-fog"><B>Cloudflare AI</B></dt><dd>আপনার কণ্ঠ শোনে, প্রতিটি শব্দের সময় মেলায়, তারপর দৃশ্য সাজায়। ফল সবচেয়ে ভালো। একটি <A href={at(lang, "/guide/cloudflare-key")}>ফ্রি কী</A> লাগে।</dd></div>
          <div><dt className="text-fog"><B>ঝটপট, AI ছাড়া</B></dt><dd>লেখার মধ্যে প্রশ্ন, সংখ্যা ও তালিকা খুঁজে প্রতিটির জন্য দৃশ্য বানায়। এক সেকেন্ড লাগে, ইন্টারনেট ছাড়াও চলে।</dd></div>
          <div><dt className="text-fog"><B>যেকোনো AI চ্যাট</B></dt><dd>তৈরি লেখাটি ChatGPT, Claude বা Gemini-তে পেস্ট করুন, উত্তরটি এনে চিত্রে দিন। কী লাগে না।</dd></div>
        </dl>
        </>
      ) : (
        <>
        <p><B>Make my video</B> takes the best way you have: AI if you added a key, the quick way if not. The others are under <B>Other ways to make it</B> in the Look step.</p>
        <dl className="space-y-5">
          <div><dt><B>Cloudflare AI</B></dt><dd>Listens to your recording, times every word, then designs the scenes. The best result. It needs a <A href={at(lang, "/guide/cloudflare-key")}>free key</A>.</dd></div>
          <div><dt><B>Quick, without AI</B></dt><dd>Finds the questions, numbers and lists in your script and gives each a scene. It takes a second and works without the internet.</dd></div>
          <div><dt><B>Any AI chat</B></dt><dd>Paste the ready text into ChatGPT, Claude or Gemini and bring the answer back. No key needed.</dd></div>
        </dl>
        </>
      ),
    },
    {
      id: "edit",
      title: L("Make it yours", "নিজের মতো করুন"),
      body: lang === "bn" ? (
        <ul className="space-y-3.5">
          <li>ছবির যেকোনো লেখায় ক্লিক করে বদলান।</li>
          <li>ছবির নিচে দৃশ্যগুলো পরপর থাকে। একটিতে ক্লিক করুন, তারপর যোগ করুন, আগে-পরে নিন বা মুছুন।</li>
          <li><B>যেভাবে দেখানো হচ্ছে</B> লেখার পাশে <B>বদলান</B> চাপলে একই কথা {N(29)} রকম সাজে দেখা যায়: চার্ট, চ্যাট, উক্তি, কাউন্টডাউন।</li>
          <li><B>লুক</B> অংশে {N(54)}টি স্টাইল, <B>ক্যাপশন</B> অংশে ক্যাপশনের ধরন, <B>মিউজিক</B> অংশে গান ও আওয়াজ।</li>
          <li><B>নিখুঁত সময়</B> চাপলে কণ্ঠসহ টাইমলাইন খোলে। দৃশ্যের কিনারা টেনে সময় বাড়ান বা কমান, কাট নিজে থেকেই শব্দের মাঝে বসে।</li>
          <li>ভুল হলে <B>আনডু</B>। বেশি পেছনে যেতে তিন বিন্দুর মেনুতে <B>আগের সংস্করণ</B> আছে।</li>
        </ul>
      ) : (
        <ul className="space-y-3.5">
          <li>Click any words in the picture to change them.</li>
          <li>Your scenes are in a row under the picture. Click one, then add, move or delete with the buttons below it.</li>
          <li>Next to <B>Shown as</B>, press <B>Change</B> to see the same words in {N(29)} forms: a chart, a chat, a quote, a countdown.</li>
          <li><B>Look</B> has {N(54)} styles, <B>Captions</B> has the caption styles, <B>Music</B> has music and effects.</li>
          <li><B>Exact timing</B> opens a timeline with your voice. Drag the edge of a scene to make it longer or shorter. Cuts settle between two words by themselves.</li>
          <li><B>Undo</B> takes back a mistake. To go back further, <B>Earlier versions</B> is in the menu with the three dots.</li>
        </ul>
      ),
    },
    {
      id: "interactive",
      title: L("Videos that people can play", "যে ভিডিও খেলা যায়"),
      body: lang === "bn" ? (
        <>
          <p>কুইজ, বেছে নেওয়ার গল্প, ভাগ্যের চাকা, উপহারের বাক্স, থ্রিডি কার্ড ও কিউব, আগে-পরে ছবি আর লিংক খোলা বোতাম: এগুলো থাকলে ভিডিও দর্শকের জন্য থামে। শুরু করুন <A href="/templates">টেমপ্লেট</A> থেকে।</p>
          <p>ডাউনলোড ধাপে <B>যে পেজে খেলা যায়</B> বাছুন। একটিমাত্র HTML ফাইল পাবেন, যা যেকোনো ফোন বা কম্পিউটারে চলে। লিংক হিসেবে পাঠাতে চাইলে Cloudflare Pages বা Netlify-র মতো ফ্রি হোস্টে রাখুন।</p>
          <p>Facebook, Instagram, TikTok আর YouTube শুধু সাধারণ ভিডিও নেয়। সেখানকার জন্য একই জায়গায় <B>সাধারণ ভিডিও</B> বাছুন।</p>
        </>
      ) : (
        <>
          <p>Quizzes, stories with choices, a lucky wheel, gift boxes, 3D cards and cubes, before and after pictures, buttons that open a link: with any of these the video stops and waits for the viewer. Start from a <A href="/templates">template</A>.</p>
          <p>In the Download step, choose <B>A page people can play</B>. You get one HTML file that runs on any phone or computer. To send it as a link, put it on a free host such as Cloudflare Pages or Netlify.</p>
          <p>Facebook, Instagram, TikTok and YouTube accept only ordinary video. For those, choose <B>A normal video</B> in the same place.</p>
        </>
      ),
    },
    {
      id: "post",
      title: L("Download and post", "ডাউনলোড ও পোস্ট"),
      body: lang === "bn" ? (
        <>
          <p>Reels, Shorts ও TikTok-এর জন্য <B>লম্বা</B>, ফিডের জন্য <B>চৌকো</B>, YouTube-এর জন্য <B>চওড়া</B>। <B>আকার ও মান</B> খুলে একসঙ্গে একাধিক আকার বাছা যায়।</p>
          <p>ভিডিও তৈরি হয় আপনার কম্পিউটারেই, তাই শেষ না হওয়া পর্যন্ত ট্যাবটি খোলা রাখুন। অন্য পাতায় কাজ করতে পারেন।</p>
          <p><A href="/captions">পোস্ট কিট</A>-এ পাবেন সাবটাইটেল ফাইল, থাম্বনেইল আর পোস্টের লেখা।</p>
        </>
      ) : (
        <>
          <p>Choose <B>Tall</B> for Reels, Shorts and TikTok, <B>Square</B> for feeds, <B>Wide</B> for YouTube. Open <B>Size and quality</B> to tick several shapes at once.</p>
          <p>The video is made on your own computer, so keep the tab open until it is done. You can work on other pages meanwhile.</p>
          <p><A href="/captions">Post kit</A> has the subtitle file, a thumbnail and the text for your post.</p>
        </>
      ),
    },
    {
      id: "safe",
      title: L("Keep your work safe", "কাজ নিরাপদ রাখুন"),
      body: lang === "bn" ? (
        <>
          <p>ভিডিওগুলো থাকে এই ব্রাউজারে, কোনো সার্ভারে নয়। তাই ব্রাউজারের ডেটা মুছলে ভিডিও-ও মুছে যায়।</p>
          <p><A href="/videos">আমার ভিডিও</A> থেকে মাঝে মাঝে <B>সব ব্যাকআপ নিন</B> চাপুন। ফাইলটি অন্য কম্পিউটারে নিয়ে গেলেও ফিরিয়ে আনা যায়। মুছে ফেলা ভিডিও ৩০ দিন বিনে থাকে।</p>
        </>
      ) : (
        <>
          <p>Your videos live in this browser, not on a server. If you clear the browser&apos;s data, they go too.</p>
          <p>Now and then, use <B>Back up everything</B> in <A href="/videos">My videos</A>. The file also restores on another computer. Deleted videos stay in the bin for 30 days.</p>
        </>
      ),
    },
  ];
  return (
    <article className="mx-auto max-w-[1320px] px-4 pt-10 pb-24 sm:px-6 lg:px-9 lg:pt-16">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "TechArticle", headline: guideMeta[lang].title, description: guideMeta[lang].description, inLanguage: lang, mainEntityOfPage: url(at(lang, "/guide")), image: url(`/og/${lang}.jpg`) },
        { "@type": "BreadcrumbList", itemListElement: [[L("Chitro", "চিত্র"), "/"], [L("Guide", "গাইড"), "/guide"]].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(at(lang, p as "/")) })) },
      ] }} />
      <h1 data-in="hang" data-now className="big max-w-[14ch] text-[clamp(48px,9vw,140px)]"><Words text={L("How to use Chitro", "চিত্র ব্যবহারের নিয়ম")} /></h1>
      <div className="mt-7 flex flex-wrap gap-2.5">
        <Link prefetch={false} href="/app?tour=1" className={buttonClass("primary", "lg")}>{L("Show me in the app", "অ্যাপেই দেখান")}</Link>
        <a href={at(lang, "/guide/cloudflare-key")} className={buttonClass("soft", "lg")}>{L("Set up the free AI key", "ফ্রি AI কী বসান")}</a>
      </div>
      <div className="mt-16 grid gap-x-16 lg:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label={L("On this page", "এই পাতায়")} className="self-start lg:sticky lg:top-28 max-lg:mb-14">
          <Contents parts={parts.map(({ id, title }) => ({ id, title }))} />
        </nav>
        <div className="space-y-20">
          {parts.map((p) => (
            <section key={p.id} id={p.id} data-in="hinge" style={{ "--open": "30deg" } as CSSProperties} className="panel scroll-mt-24 px-6 pt-9 pb-10 sm:px-10">
              <h2 data-in="hang" className="big text-[clamp(34px,4.4vw,60px)]"><Words text={p.title} from={2} /></h2>
              <div className={cx("mt-5 max-w-[64ch] space-y-4 text-[17.500px] leading-relaxed text-mist")}>{p.body}</div>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
