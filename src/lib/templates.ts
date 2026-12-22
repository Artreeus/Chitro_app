import { timeFromScript } from "./audio/align";
import { build, type Draft } from "./drafts";
import { PLAY_TEMPLATES } from "./templatesPlay";
import { SPACE_TEMPLATES } from "./templatesSpace";
import { blankProject, uid, type Aspect, type AudioMix, type CaptionStyle, type Energy, type MusicMood, type VideoProject } from "./schema";

/**
 * Complete starter videos: script, look, scenes, captions and music, in English and Bangla. People
 * change the words and add their voice. Facts in the scripts are well established, and anything that
 * stands for the user's own business is plainly sample text.
 */

type Lang = "en" | "bn";
type T = Record<Lang, string>;
export const TEMPLATE_KINDS = ["business", "learning", "social", "story", "occasion"] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];

interface Cut {
  name: string;
  script: string;
  scenes: Draft[];
}
export interface Template {
  id: string;
  kind: TemplateKind;
  blurb: T;
  themeId: string;
  music: MusicMood;
  captions: CaptionStyle;
  energy: Energy;
  /** The scene shown on the card while it is still. */
  cover: number;
  en: Cut;
  bn: Cut;
}

const CLASSIC: Template[] = [
  {
    id: "product-launch", kind: "business", themeId: "midnight-horizon", music: "epic", captions: "reveal", energy: "lively", cover: 1,
    blurb: { en: "Tease the problem, reveal the product, show why it is better.", bn: "সমস্যা দেখান, পণ্য আনুন, কেন ভালো তা বোঝান।" },
    en: {
      name: "Product launch",
      script: `What if planning your week took only five minutes? Meet the new way to plan. It is simple, it is quick, and it is private. Add a task, set a time, and get a gentle reminder. No long setup. No crowded screen. Just your day, in order. Try it free today. Tap the link to begin.`,
      scenes: [
        { at: "", layout: "question-hook", headline: "What if planning took five minutes?", highlight: "five minutes", icon: "calendar-clock" },
        { at: "Meet the", layout: "hero-title", headline: "Meet the new way to plan", highlight: "new way", icon: "sparkles", transition: "iris" },
        { at: "It is", layout: "feature-grid", headline: "Built around you", highlight: "you", items: ["Simple", "Quick", "Private"], itemIcons: ["feather", "zap", "lock"], transition: "push" },
        { at: "Add a", layout: "notifications", headline: "It remembers for you", highlight: "remembers", items: ["Add a task", "Set a time", "Get a gentle reminder"], itemIcons: ["plus", "clock", "bell-ring"], icon: "bell", transition: "iris" },
        { at: "No long", layout: "comparison", headline: "Less fuss, more done", highlight: "more done", comparison: { leftTitle: "Before", leftItems: ["Long setup", "Crowded screen"], rightTitle: "Now", rightItems: ["Your day, in order"] }, transition: "split" },
        { at: "Try it", layout: "cta", headline: "Try it free today", highlight: "free", button: "Get started", icon: "rocket", transition: "flash" },
      ],
    },
    bn: {
      name: "নতুন পণ্যের ঘোষণা",
      script: `পুরো সপ্তাহের পরিকল্পনা যদি পাঁচ মিনিটেই হয়ে যেত? দেখে নিন পরিকল্পনার নতুন উপায়। এটা সহজ, এটা দ্রুত, আর এটা একান্ত আপনার। কাজ লিখুন, সময় ঠিক করুন, আর ঠিক সময়ে মনে করিয়ে দেওয়া হবে। লম্বা সেটআপ নেই। এলোমেলো স্ক্রিন নেই। শুধু আপনার দিন, গুছিয়ে। আজই ফ্রি ব্যবহার করে দেখুন। শুরু করতে লিংকে চাপুন।`,
      scenes: [
        { at: "", layout: "question-hook", headline: "পাঁচ মিনিটে পুরো সপ্তাহের পরিকল্পনা?", highlight: "পাঁচ মিনিটে", icon: "calendar-clock" },
        { at: "দেখে নিন", layout: "hero-title", headline: "পরিকল্পনার নতুন উপায়", highlight: "নতুন উপায়", icon: "sparkles", transition: "iris" },
        { at: "এটা সহজ", layout: "feature-grid", headline: "আপনার কথা ভেবেই তৈরি", highlight: "আপনার", items: ["সহজ", "দ্রুত", "একান্ত আপনার"], itemIcons: ["feather", "zap", "lock"], transition: "push" },
        { at: "কাজ লিখুন", layout: "notifications", headline: "মনে রাখার দায়িত্ব এর", highlight: "মনে রাখার", items: ["কাজ লিখুন", "সময় ঠিক করুন", "ঠিক সময়ে মনে করিয়ে দেবে"], itemIcons: ["plus", "clock", "bell-ring"], icon: "bell", transition: "iris" },
        { at: "লম্বা সেটআপ", layout: "comparison", headline: "ঝামেলা কম, কাজ বেশি", highlight: "কাজ বেশি", comparison: { leftTitle: "আগে", leftItems: ["লম্বা সেটআপ", "এলোমেলো স্ক্রিন"], rightTitle: "এখন", rightItems: ["গোছানো একটি দিন"] }, transition: "split" },
        { at: "আজই ফ্রি", layout: "cta", headline: "আজই ফ্রি ব্যবহার করুন", highlight: "ফ্রি", button: "শুরু করুন", icon: "rocket", transition: "flash" },
      ],
    },
  },
  {
    id: "three-tips", kind: "social", themeId: "creator-pop", music: "playful", captions: "word", energy: "max", cover: 2,
    blurb: { en: "Three quick tips with bouncing words, made for Shorts and Reels.", bn: "লাফানো শব্দে তিনটি টিপস, শর্টস আর রিলসের জন্য।" },
    en: {
      name: "Three quick tips",
      script: `Want to wake up early without hating it? Here are three tips that really help. Tip one. Put your phone across the room. Tip two. Drink a glass of water first. Tip three. Go to bed at the same time every night. Start with just one tonight. Small steps win. Save this for tomorrow morning.`,
      scenes: [
        { at: "", layout: "question-hook", headline: "Want to wake up early?", highlight: "early", icon: "alarm-clock" },
        { at: "Here are", layout: "hero-title", headline: "Three tips that really help", highlight: "really help", icon: "lightbulb", transition: "zoom-pop" },
        { at: "Tip one", layout: "big-stat", headline: "Put your phone across the room", highlight: "across the room", stat: { value: "1", label: "" }, icon: "smartphone", transition: "whip" },
        { at: "Tip two", layout: "big-stat", headline: "Drink a glass of water first", highlight: "water", stat: { value: "2", label: "" }, icon: "glass-water", transition: "whip" },
        { at: "Tip three", layout: "big-stat", headline: "Go to bed at the same time", highlight: "same time", stat: { value: "3", label: "" }, icon: "moon", transition: "whip" },
        { at: "Start with", layout: "kinetic-text", headline: "Start with just one tonight", highlight: "one win", icon: "footprints", transition: "flash" },
        { at: "Save this", layout: "cta", headline: "Save this for tomorrow", highlight: "tomorrow", button: "Save it now", icon: "bookmark", transition: "zoom-pop" },
      ],
    },
    bn: {
      name: "তিনটি ঝটপট টিপস",
      script: `ভোরে উঠতে চান, কিন্তু কষ্ট লাগে? কাজে আসার মতো তিনটি টিপস শুনুন। টিপস এক। ফোনটা ঘরের অন্য পাশে রাখুন। টিপস দুই। উঠেই এক গ্লাস পানি খান। টিপস তিন। প্রতি রাতে একই সময়ে ঘুমান। আজ রাতে শুধু একটি দিয়ে শুরু করুন। ছোট পদক্ষেপই জেতে। কাল সকালের জন্য সেভ করে রাখুন।`,
      scenes: [
        { at: "", layout: "question-hook", headline: "ভোরে উঠতে চান?", highlight: "ভোরে", icon: "alarm-clock" },
        { at: "কাজে আসার", layout: "hero-title", headline: "কাজে আসার মতো তিনটি টিপস", highlight: "তিনটি টিপস", icon: "lightbulb", transition: "zoom-pop" },
        { at: "টিপস এক", layout: "big-stat", headline: "ফোন রাখুন ঘরের অন্য পাশে", highlight: "অন্য পাশে", stat: { value: "১", label: "" }, icon: "smartphone", transition: "whip" },
        { at: "টিপস দুই", layout: "big-stat", headline: "উঠেই এক গ্লাস পানি", highlight: "পানি", stat: { value: "২", label: "" }, icon: "glass-water", transition: "whip" },
        { at: "টিপস তিন", layout: "big-stat", headline: "প্রতি রাতে একই সময়ে ঘুম", highlight: "একই সময়ে", stat: { value: "৩", label: "" }, icon: "moon", transition: "whip" },
        { at: "আজ রাতে", layout: "kinetic-text", headline: "শুধু একটি দিয়ে শুরু করুন", highlight: "একটি জেতে", icon: "footprints", transition: "flash" },
        { at: "কাল সকালের", layout: "cta", headline: "কালকের জন্য সেভ করুন", highlight: "সেভ", button: "এখনই সেভ করুন", icon: "bookmark", transition: "zoom-pop" },
      ],
    },
  },
  {
    id: "myth-buster", kind: "learning", themeId: "neo-brutalist", music: "uplift", captions: "boxed", energy: "lively", cover: 1,
    blurb: { en: "Cross out three popular myths and stamp in the facts.", bn: "তিনটি প্রচলিত ভুল কেটে দিন, আসল কথা বসান।" },
    en: {
      name: "Myth buster",
      script: `Three things you probably believe are wrong. Myth: we only use ten percent of our brain. Fact: scans show we use almost all of it. Myth: goldfish forget everything in three seconds. Fact: they can remember things for months. Myth: lightning never strikes the same place twice. Fact: tall towers get hit again and again. Which one surprised you the most? Tell me in the comments.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Three things you believe are wrong", highlight: "wrong", icon: "triangle-alert" },
        { at: "Myth: we", layout: "myth-fact", headline: "The brain", highlight: "brain", comparison: { leftTitle: "We only use ten percent of our brain", rightTitle: "We use almost all of it" }, icon: "brain", transition: "push" },
        { at: "Myth: goldfish", layout: "myth-fact", headline: "The goldfish", highlight: "goldfish", comparison: { leftTitle: "Goldfish forget everything in three seconds", rightTitle: "They can remember for months" }, icon: "fish", transition: "split" },
        { at: "Myth: lightning", layout: "myth-fact", headline: "The lightning", highlight: "lightning", comparison: { leftTitle: "Lightning never strikes the same place twice", rightTitle: "Tall towers get hit again and again" }, icon: "zap", transition: "push" },
        { at: "Which one", layout: "question-hook", headline: "Which one surprised you?", highlight: "surprised", icon: "circle-question-mark", transition: "zoom-pop" },
        { at: "Tell me", layout: "cta", headline: "Tell me in the comments", highlight: "comments", button: "Comment below", icon: "message-circle", transition: "push" },
      ],
    },
    bn: {
      name: "ভুল ভাঙার ভিডিও",
      script: `তিনটি কথা আপনি হয়তো বিশ্বাস করেন, কিন্তু সেগুলো ভুল। ভুল ধারণা: আমরা মস্তিষ্কের মাত্র দশ ভাগ ব্যবহার করি। আসল কথা: স্ক্যানে দেখা যায়, প্রায় পুরোটাই ব্যবহার করি। ভুল ধারণা: গোল্ডফিশ তিন সেকেন্ডেই সব ভুলে যায়। আসল কথা: ওরা মাসের পর মাস মনে রাখতে পারে। ভুল ধারণা: এক জায়গায় দুবার বাজ পড়ে না। আসল কথা: উঁচু টাওয়ারে বারবার বাজ পড়ে। কোনটা জেনে সবচেয়ে অবাক হলেন? কমেন্টে জানান।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "তিনটি কথা, তিনটিই ভুল", highlight: "তিনটিই ভুল", icon: "triangle-alert" },
        { at: "ভুল ধারণা: আমরা", layout: "myth-fact", headline: "মস্তিষ্ক", highlight: "মস্তিষ্ক", comparison: { leftTitle: "মস্তিষ্কের মাত্র দশ ভাগ ব্যবহার করি", rightTitle: "প্রায় পুরোটাই ব্যবহার করি" }, icon: "brain", transition: "push" },
        { at: "ভুল ধারণা: গোল্ডফিশ", layout: "myth-fact", headline: "গোল্ডফিশ", highlight: "গোল্ডফিশ", comparison: { leftTitle: "তিন সেকেন্ডেই সব ভুলে যায়", rightTitle: "মাসের পর মাস মনে রাখতে পারে" }, icon: "fish", transition: "split" },
        { at: "ভুল ধারণা: এক", layout: "myth-fact", headline: "বজ্রপাত", highlight: "বজ্রপাত", comparison: { leftTitle: "এক জায়গায় দুবার বাজ পড়ে না", rightTitle: "উঁচু টাওয়ারে বারবার বাজ পড়ে" }, icon: "zap", transition: "push" },
        { at: "কোনটা জেনে", layout: "question-hook", headline: "কোনটা জেনে অবাক হলেন?", highlight: "অবাক", icon: "circle-question-mark", transition: "zoom-pop" },
        { at: "কমেন্টে জানান", layout: "cta", headline: "কমেন্টে জানান", highlight: "কমেন্টে", button: "নিচে লিখুন", icon: "message-circle", transition: "push" },
      ],
    },
  },
  {
    id: "quiz-time", kind: "social", themeId: "memphis-party", music: "playful", captions: "pill", energy: "lively", cover: 1,
    blurb: { en: "Three questions with a timer and a reveal. Viewers stay for the answer.", bn: "টাইমারসহ তিনটি প্রশ্ন। উত্তর জানতে দর্শক থেকে যাবে।" },
    en: {
      name: "Quiz time",
      script: `Can you get three out of three? Question one. Which planet is the biggest? Is it Mars, Saturn, Jupiter or Earth? The answer is Jupiter. Question two. How many bones are in an adult body? Is it 106, 206 or 306? The answer is 206. Question three. Which ocean is the largest? Atlantic, Indian or Pacific? The answer is the Pacific. How many did you get right? Share your score with a friend.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Can you get three out of three?", highlight: "three out of three", icon: "trophy" },
        { at: "Question one", layout: "quiz", headline: "Which planet is the biggest?", highlight: "biggest", items: ["Mars", "Saturn", "Jupiter", "Earth"], answer: 2, icon: "orbit", transition: "tiles" },
        { at: "Question two", layout: "quiz", headline: "How many bones are in an adult body?", highlight: "bones", items: ["106", "206", "306"], answer: 1, icon: "bone", transition: "tiles" },
        { at: "Question three", layout: "quiz", headline: "Which ocean is the largest?", highlight: "largest", items: ["Atlantic", "Indian", "Pacific"], answer: 2, icon: "waves", transition: "tiles" },
        { at: "How many did", layout: "question-hook", headline: "How many did you get right?", highlight: "right", icon: "circle-check", transition: "zoom-pop" },
        { at: "Share your", layout: "cta", headline: "Share your score", highlight: "score", button: "Send to a friend", icon: "send", transition: "liquid" },
      ],
    },
    bn: {
      name: "কুইজ সময়",
      script: `তিনে তিন পাবেন তো? প্রথম প্রশ্ন। সবচেয়ে বড় গ্রহ কোনটি? মঙ্গল, শনি, বৃহস্পতি নাকি পৃথিবী? উত্তর হলো বৃহস্পতি। দ্বিতীয় প্রশ্ন। একজন প্রাপ্তবয়স্ক মানুষের শরীরে কয়টি হাড়? ১০৬, ২০৬ নাকি ৩০৬? উত্তর হলো ২০৬। তৃতীয় প্রশ্ন। সবচেয়ে বড় মহাসাগর কোনটি? আটলান্টিক, ভারত নাকি প্রশান্ত? উত্তর হলো প্রশান্ত মহাসাগর। আপনার কয়টা ঠিক হলো? বন্ধুকে স্কোর পাঠিয়ে দিন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "তিনে তিন পাবেন তো?", highlight: "তিনে তিন", icon: "trophy" },
        { at: "প্রথম প্রশ্ন", layout: "quiz", headline: "সবচেয়ে বড় গ্রহ কোনটি?", highlight: "বড় গ্রহ", items: ["মঙ্গল", "শনি", "বৃহস্পতি", "পৃথিবী"], answer: 2, icon: "orbit", transition: "tiles" },
        { at: "দ্বিতীয় প্রশ্ন", layout: "quiz", headline: "মানুষের শরীরে কয়টি হাড়?", highlight: "কয়টি হাড়", items: ["১০৬", "২০৬", "৩০৬"], answer: 1, icon: "bone", transition: "tiles" },
        { at: "তৃতীয় প্রশ্ন", layout: "quiz", headline: "সবচেয়ে বড় মহাসাগর কোনটি?", highlight: "মহাসাগর", items: ["আটলান্টিক", "ভারত", "প্রশান্ত"], answer: 2, icon: "waves", transition: "tiles" },
        { at: "আপনার কয়টা", layout: "question-hook", headline: "আপনার কয়টা ঠিক হলো?", highlight: "ঠিক", icon: "circle-check", transition: "zoom-pop" },
        { at: "বন্ধুকে স্কোর", layout: "cta", headline: "স্কোর শেয়ার করুন", highlight: "স্কোর", button: "বন্ধুকে পাঠান", icon: "send", transition: "liquid" },
      ],
    },
  },
  {
    id: "history-story", kind: "story", themeId: "paper-cutout", music: "calm", captions: "karaoke", energy: "lively", cover: 0,
    blurb: { en: "A short history told with dates, a timeline and a chat.", bn: "সাল, সময়রেখা আর চ্যাটে বলা ছোট্ট ইতিহাস।" },
    en: {
      name: "A short history",
      script: `How did the whole world fit inside a phone? In 1876, Alexander Graham Bell got his telephone patent. In 1973, the first handheld mobile call was made on a street in New York. In 1992, the first text message was sent. It said Merry Christmas. Then in 2007, touch screen phones took off. Today, billions of people carry one. What do you think comes next? Follow along to find out.`,
      scenes: [
        { at: "", layout: "question-hook", headline: "How did the world fit inside a phone?", highlight: "inside a phone", icon: "smartphone" },
        { at: "In 1876", layout: "timeline", headline: "From wire to street", highlight: "wire", items: ["1876: Bell's telephone patent", "1973: First handheld mobile call"], icon: "phone", transition: "liquid" },
        { at: "In 1992", layout: "chat-bubble", headline: "1992: the first text message", highlight: "first text", messages: [{ from: "them", text: "Merry Christmas" }], icon: "message-square", transition: "slide-up" },
        { at: "Then in", layout: "big-stat", headline: "Touch screen phones take off", highlight: "take off", stat: { value: "2007", label: "" }, icon: "pointer", transition: "liquid" },
        { at: "Today, billions", layout: "hero-title", headline: "Billions of people carry one", highlight: "Billions", icon: "globe", transition: "iris" },
        { at: "What do", layout: "question-hook", headline: "What comes next?", highlight: "next", icon: "telescope", transition: "slide-up" },
        { at: "Follow along", layout: "cta", headline: "Follow along to find out", highlight: "find out", button: "Follow", icon: "bell", transition: "liquid" },
      ],
    },
    bn: {
      name: "ছোট্ট ইতিহাস",
      script: `পুরো পৃথিবী একটা ফোনে ঢুকে গেল কীভাবে? ১৮৭৬ সালে আলেকজান্ডার গ্রাহাম বেল টেলিফোনের পেটেন্ট পান। ১৯৭৩ সালে নিউ ইয়র্কের রাস্তায় হাতে ধরা মোবাইলে প্রথম কল করা হয়। ১৯৯২ সালে পাঠানো হয় প্রথম টেক্সট মেসেজ। তাতে লেখা ছিল, মেরি ক্রিসমাস। তারপর ২০০৭ সালে টাচ স্ক্রিন ফোন ছড়িয়ে পড়ে। আজ কোটি কোটি মানুষের হাতে একটি করে ফোন। এরপর কী আসবে বলে মনে হয়? জানতে সঙ্গে থাকুন।`,
      scenes: [
        { at: "", layout: "question-hook", headline: "পুরো পৃথিবী একটা ফোনে কীভাবে?", highlight: "একটা ফোনে", icon: "smartphone" },
        { at: "১৮৭৬ সালে", layout: "timeline", headline: "তার থেকে রাস্তায়", highlight: "রাস্তায়", items: ["১৮৭৬: বেলের টেলিফোন পেটেন্ট", "১৯৭৩: হাতে ধরা মোবাইলে প্রথম কল"], icon: "phone", transition: "liquid" },
        { at: "১৯৯২ সালে", layout: "chat-bubble", headline: "১৯৯২: প্রথম টেক্সট মেসেজ", highlight: "প্রথম টেক্সট", messages: [{ from: "them", text: "মেরি ক্রিসমাস" }], icon: "message-square", transition: "slide-up" },
        { at: "তারপর ২০০৭", layout: "big-stat", headline: "ছড়িয়ে পড়ল টাচ স্ক্রিন ফোন", highlight: "টাচ স্ক্রিন", stat: { value: "২০০৭", label: "" }, icon: "pointer", transition: "liquid" },
        { at: "আজ কোটি", layout: "hero-title", headline: "কোটি কোটি মানুষের হাতে", highlight: "কোটি কোটি", icon: "globe", transition: "iris" },
        { at: "এরপর কী", layout: "question-hook", headline: "এরপর কী আসবে?", highlight: "এরপর", icon: "telescope", transition: "slide-up" },
        { at: "জানতে সঙ্গে", layout: "cta", headline: "জানতে সঙ্গে থাকুন", highlight: "সঙ্গে", button: "ফলো করুন", icon: "bell", transition: "liquid" },
      ],
    },
  },
  {
    id: "flash-sale", kind: "business", themeId: "kinetic-poster", music: "uplift", captions: "boxed", energy: "max", cover: 1,
    blurb: { en: "Loud, fast and clear. Change the discount and the date.", bn: "জোরালো, দ্রুত, স্পষ্ট। ছাড় আর তারিখ বদলে নিন।" },
    en: {
      name: "Flash sale",
      script: `Stop. This one is for this weekend only. Everything in the store is 30% off. Shoes, bags, shirts and gifts. Order today and get free delivery. The sale ends on Sunday at midnight. When it is gone, it is gone. Tap the link and shop now.`,
      scenes: [
        { at: "", layout: "kinetic-text", headline: "This weekend only", highlight: "weekend", icon: "hand" },
        { at: "Everything in", layout: "big-stat", headline: "off everything in the store", highlight: "everything", stat: { value: "30%", label: "" }, icon: "badge-percent", transition: "panels" },
        { at: "Shoes, bags", layout: "feature-grid", headline: "Pick your favourites", highlight: "favourites", items: ["Shoes", "Bags", "Shirts", "Gifts"], itemIcons: ["footprints", "shopping-bag", "shirt", "gift"], icon: "store", transition: "push" },
        { at: "Order today", layout: "hero-title", headline: "Free delivery today", highlight: "Free", icon: "truck", transition: "panels" },
        { at: "The sale", layout: "hero-title", headline: "Ends Sunday at midnight", highlight: "Sunday", icon: "clock", transition: "whip" },
        { at: "When it", layout: "kinetic-text", headline: "When it is gone, it is gone", highlight: "gone", icon: "timer", transition: "flash" },
        { at: "Tap the", layout: "cta", headline: "Shop the sale", highlight: "sale", button: "Shop now", icon: "shopping-cart", transition: "panels" },
      ],
    },
    bn: {
      name: "ঝটপট সেল",
      script: `থামুন। এই অফার শুধু এই সপ্তাহের জন্য। দোকানের সবকিছুতে ৩০% ছাড়। জুতা, ব্যাগ, শার্ট আর উপহার। আজ অর্ডার করলে ডেলিভারি একদম ফ্রি। অফার শেষ হবে শুক্রবার রাত বারোটায়। শেষ মানে কিন্তু একেবারে শেষ। লিংকে চাপুন, এখনই কিনুন।`,
      scenes: [
        { at: "", layout: "kinetic-text", headline: "শুধু এই সপ্তাহের জন্য", highlight: "সপ্তাহের", icon: "hand" },
        { at: "দোকানের সবকিছুতে", layout: "big-stat", headline: "ছাড়, দোকানের সবকিছুতে", highlight: "সবকিছুতে", stat: { value: "৩০%", label: "" }, icon: "badge-percent", transition: "panels" },
        { at: "জুতা, ব্যাগ", layout: "feature-grid", headline: "পছন্দেরটা বেছে নিন", highlight: "পছন্দেরটা", items: ["জুতা", "ব্যাগ", "শার্ট", "উপহার"], itemIcons: ["footprints", "shopping-bag", "shirt", "gift"], icon: "store", transition: "push" },
        { at: "আজ অর্ডার", layout: "hero-title", headline: "আজ ডেলিভারি ফ্রি", highlight: "ফ্রি", icon: "truck", transition: "panels" },
        { at: "অফার শেষ", layout: "hero-title", headline: "শেষ শুক্রবার রাত বারোটায়", highlight: "শুক্রবার", icon: "clock", transition: "whip" },
        { at: "শেষ মানে", layout: "kinetic-text", headline: "শেষ মানে একেবারে শেষ", highlight: "একেবারে", icon: "timer", transition: "flash" },
        { at: "লিংকে চাপুন", layout: "cta", headline: "এখনই কিনুন", highlight: "এখনই", button: "কেনাকাটা শুরু", icon: "shopping-cart", transition: "panels" },
      ],
    },
  },
  {
    id: "recipe-steps", kind: "learning", themeId: "rickshaw-art", music: "playful", captions: "pill", energy: "lively", cover: 0,
    blurb: { en: "A recipe in four steps, painted like a Dhaka rickshaw.", bn: "চার ধাপে রেসিপি, রিকশাচিত্রের রঙে।" },
    en: {
      name: "Recipe in four steps",
      script: `Here is street style milk tea in four steps. First, boil two cups of water with crushed ginger. Second, add two spoons of tea leaves. Third, pour in one cup of milk and some sugar. Finally, simmer for five minutes and strain. The secret is patience, so let it boil slowly. What do you add to your tea? Tell us below.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Street style milk tea", subtitle: "Ready in four steps", highlight: "milk tea", icon: "coffee" },
        { at: "First, boil", layout: "steps", headline: "Make it like this", highlight: "like this", items: ["Boil water with ginger", "Add two spoons of tea leaves", "Pour in milk and sugar", "Simmer five minutes and strain"], icon: "list-ordered", transition: "panels" },
        { at: "The secret", layout: "quote", headline: "The secret is patience", highlight: "patience", attribution: "Every good tea stall", icon: "flame", transition: "iris" },
        { at: "What do", layout: "question-hook", headline: "What do you add to your tea?", highlight: "your tea", icon: "circle-question-mark", transition: "zoom-pop" },
        { at: "Tell us", layout: "cta", headline: "Tell us below", highlight: "below", button: "Comment now", icon: "message-circle", transition: "panels" },
      ],
    },
    bn: {
      name: "চার ধাপে রেসিপি",
      script: `টং দোকানের মতো দুধ চা, মাত্র চার ধাপে। প্রথমে, ছেঁচা আদা দিয়ে দুই কাপ পানি ফুটান। এরপর, দুই চামচ চা পাতা দিন। তারপর, এক কাপ দুধ আর চিনি ঢালুন। সবশেষে, পাঁচ মিনিট জ্বাল দিয়ে ছেঁকে নিন। আসল রহস্য হলো ধৈর্য, তাই ধীরে ফুটতে দিন। আপনার চায়ে আপনি কী দেন? কমেন্টে জানান।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "টং দোকানের দুধ চা", subtitle: "মাত্র চার ধাপে", highlight: "দুধ চা", icon: "coffee" },
        { at: "প্রথমে, ছেঁচা", layout: "steps", headline: "যেভাবে বানাবেন", highlight: "বানাবেন", items: ["আদা দিয়ে পানি ফুটান", "দুই চামচ চা পাতা দিন", "দুধ আর চিনি ঢালুন", "পাঁচ মিনিট জ্বাল দিয়ে ছেঁকে নিন"], icon: "list-ordered", transition: "panels" },
        { at: "আসল রহস্য", layout: "quote", headline: "আসল রহস্য হলো ধৈর্য", highlight: "ধৈর্য", attribution: "পাড়ার টং দোকান", icon: "flame", transition: "iris" },
        { at: "আপনার চায়ে", layout: "question-hook", headline: "আপনার চায়ে আপনি কী দেন?", highlight: "আপনার চায়ে", icon: "circle-question-mark", transition: "zoom-pop" },
        { at: "কমেন্টে জানান", layout: "cta", headline: "কমেন্টে জানান", highlight: "কমেন্টে", button: "এখনই লিখুন", icon: "message-circle", transition: "panels" },
      ],
    },
  },
  {
    id: "business-report", kind: "business", themeId: "market-pulse", music: "focus", captions: "karaoke", energy: "lively", cover: 1,
    blurb: { en: "Your numbers as moving charts. The figures are samples, so put in your own.", bn: "আপনার হিসাব চলমান চার্টে। সংখ্যাগুলো নমুনা, নিজেরটা বসান।" },
    en: {
      name: "Results in one minute",
      script: `Here is our first half of the year in one minute. Orders grew every month, from 120 in January to 340 in June. And people came back. 68% of our customers ordered again. Three things made the difference. Faster delivery, better packaging and quick replies. Next, we are opening in two new cities. Thank you for growing with us.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Six months in one minute", highlight: "one minute", icon: "chart-line" },
        { at: "Orders grew", layout: "line-chart", headline: "Orders grew every month", highlight: "every month", bars: [{ label: "Jan", value: 120 }, { label: "Feb", value: 165 }, { label: "Mar", value: 190 }, { label: "Apr", value: 245 }, { label: "May", value: 290 }, { label: "Jun", value: 340 }], icon: "trending-up", transition: "push" },
        { at: "And people", layout: "progress-ring", headline: "of customers ordered again", highlight: "again", stat: { value: "68%", label: "" }, icon: "repeat", transition: "zoom-pop" },
        { at: "Three things", layout: "feature-grid", headline: "What made the difference", highlight: "difference", items: ["Faster delivery", "Better packaging", "Quick replies"], itemIcons: ["truck", "package", "message-circle"], icon: "target", transition: "push" },
        { at: "Next, we", layout: "hero-title", headline: "Next stop: two new cities", highlight: "two new cities", icon: "map-pin", transition: "split" },
        { at: "Thank you", layout: "cta", headline: "Thank you for growing with us", highlight: "Thank you", button: "Follow our journey", icon: "heart-handshake", transition: "push" },
      ],
    },
    bn: {
      name: "এক মিনিটে ফলাফল",
      script: `আমাদের বছরের প্রথম ছয় মাস, এক মিনিটে। অর্ডার বেড়েছে প্রতি মাসে, জানুয়ারির ১২০ থেকে জুনের ৩৪০। মানুষ আবার ফিরেও এসেছেন। ৬৮% গ্রাহক দ্বিতীয়বার অর্ডার করেছেন। তিনটি কাজ বদলে দিয়েছে সব। দ্রুত ডেলিভারি, ভালো প্যাকেট আর চটপট উত্তর। এবার আমরা যাচ্ছি নতুন দুটি শহরে। আমাদের সঙ্গে থাকার জন্য ধন্যবাদ।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "ছয় মাস, এক মিনিটে", highlight: "এক মিনিটে", icon: "chart-line" },
        { at: "অর্ডার বেড়েছে", layout: "line-chart", headline: "প্রতি মাসে বেড়েছে অর্ডার", highlight: "প্রতি মাসে", bars: [{ label: "জানু", value: 120 }, { label: "ফেব্রু", value: 165 }, { label: "মার্চ", value: 190 }, { label: "এপ্রিল", value: 245 }, { label: "মে", value: 290 }, { label: "জুন", value: 340 }], icon: "trending-up", transition: "push" },
        { at: "মানুষ আবার", layout: "progress-ring", headline: "গ্রাহক আবার অর্ডার করেছেন", highlight: "আবার", stat: { value: "৬৮%", label: "" }, icon: "repeat", transition: "zoom-pop" },
        { at: "তিনটি কাজ", layout: "feature-grid", headline: "যা বদলে দিয়েছে সব", highlight: "বদলে", items: ["দ্রুত ডেলিভারি", "ভালো প্যাকেট", "চটপট উত্তর"], itemIcons: ["truck", "package", "message-circle"], icon: "target", transition: "push" },
        { at: "এবার আমরা", layout: "hero-title", headline: "এবার নতুন দুটি শহরে", highlight: "নতুন দুটি শহরে", icon: "map-pin", transition: "split" },
        { at: "আমাদের সঙ্গে", layout: "cta", headline: "সঙ্গে থাকার জন্য ধন্যবাদ", highlight: "ধন্যবাদ", button: "পাশে থাকুন", icon: "heart-handshake", transition: "push" },
      ],
    },
  },
  {
    id: "customer-words", kind: "business", themeId: "liquid-glass", music: "calm", captions: "pill", energy: "calm", cover: 1,
    blurb: { en: "Shows a real review as a post. Paste in your customer's own words.", bn: "আসল রিভিউ পোস্টের মতো দেখান। গ্রাহকের নিজের কথা বসান।" },
    en: {
      name: "Customer words",
      script: `What do people say after one month with us? Here is a message we loved. Paste your customer's own words here. Keep them short and keep them real. Why did they stay? Three reasons. It is easy to use, the price is honest, and help comes fast. Want the same? Send us a message today.`,
      scenes: [
        { at: "", layout: "question-hook", headline: "What do people say after one month?", highlight: "one month", icon: "message-circle-question-mark" },
        { at: "Here is", layout: "social-post", headline: "Paste your customer's own words here", highlight: "own words", subtitle: "Customer since month, year", attribution: "Customer name", icon: "user-round", transition: "split" },
        { at: "Why did", layout: "feature-grid", headline: "Why did they stay?", highlight: "stay", items: ["Easy to use", "Honest price", "Fast help"], itemIcons: ["thumbs-up", "badge-check", "headphones"], icon: "heart", transition: "liquid" },
        { at: "Want the", layout: "cta", headline: "Want the same?", highlight: "same", button: "Message us", icon: "send", transition: "split" },
      ],
    },
    bn: {
      name: "গ্রাহকের কথা",
      script: `এক মাস ব্যবহারের পর মানুষ কী বলেন? আমাদের খুব প্রিয় একটি বার্তা দেখুন। এখানে আপনার গ্রাহকের নিজের কথা বসান। ছোট রাখুন, আসল রাখুন। কেন তাঁরা থেকে গেলেন? তিনটি কারণ। ব্যবহার সহজ, দাম ন্যায্য, আর সাহায্য আসে দ্রুত। আপনিও চান? আজই মেসেজ দিন।`,
      scenes: [
        { at: "", layout: "question-hook", headline: "এক মাস পর মানুষ কী বলেন?", highlight: "এক মাস পর", icon: "message-circle-question-mark" },
        { at: "আমাদের খুব", layout: "social-post", headline: "এখানে গ্রাহকের নিজের কথা বসান", highlight: "নিজের কথা", subtitle: "যবে থেকে গ্রাহক", attribution: "গ্রাহকের নাম", icon: "user-round", transition: "split" },
        { at: "কেন তাঁরা", layout: "feature-grid", headline: "কেন তাঁরা থেকে গেলেন?", highlight: "থেকে গেলেন", items: ["ব্যবহার সহজ", "দাম ন্যায্য", "সাহায্য দ্রুত"], itemIcons: ["thumbs-up", "badge-check", "headphones"], icon: "heart", transition: "liquid" },
        { at: "আপনিও চান", layout: "cta", headline: "আপনিও চান?", highlight: "আপনিও", button: "মেসেজ দিন", icon: "send", transition: "split" },
      ],
    },
  },
  {
    id: "event-invite", kind: "occasion", themeId: "grainy-sunset", music: "calm", captions: "karaoke", energy: "calm", cover: 0,
    blurb: { en: "A warm invitation with date, place and what to expect.", bn: "তারিখ, জায়গা আর আয়োজনসহ উষ্ণ নিমন্ত্রণ।" },
    en: {
      name: "Event invitation",
      script: `You are invited to an evening to remember. Join us on the tenth of January, at six in the evening. There will be music, good food and old friends. Come to the community hall, on the second floor. Bring your family with you. Please reply this week so we can save your seats. See you there.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "You are invited", subtitle: "An evening to remember", highlight: "invited", icon: "mail-open" },
        { at: "Join us", layout: "big-stat", headline: "Six in the evening", highlight: "evening", stat: { value: "10 January", label: "" }, icon: "calendar-days", transition: "liquid" },
        { at: "There will", layout: "feature-grid", headline: "What to expect", highlight: "expect", items: ["Music", "Good food", "Old friends"], itemIcons: ["music", "utensils", "users"], icon: "party-popper", transition: "iris" },
        { at: "Come to", layout: "hero-title", headline: "Community hall, second floor", subtitle: "Bring your family", highlight: "Community hall", icon: "map-pin", transition: "slide-up" },
        { at: "Please reply", layout: "cta", headline: "Shall we save your seats?", highlight: "your seats", button: "Reply this week", icon: "armchair", transition: "liquid" },
      ],
    },
    bn: {
      name: "অনুষ্ঠানের নিমন্ত্রণ",
      script: `মনে রাখার মতো এক সন্ধ্যায় আপনাকে নিমন্ত্রণ। আসুন দশই জানুয়ারি, সন্ধ্যা ছয়টায়। থাকবে গান, ভালো খাবার আর পুরোনো বন্ধুরা। ঠিকানা, কমিউনিটি হলের দ্বিতীয় তলা। পরিবারকে সঙ্গে আনবেন। এই সপ্তাহেই জানিয়ে দিন, আমরা আসন রেখে দেব। দেখা হবে।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "আপনাকে নিমন্ত্রণ", subtitle: "মনে রাখার মতো এক সন্ধ্যা", highlight: "নিমন্ত্রণ", icon: "mail-open" },
        { at: "আসুন দশই", layout: "big-stat", headline: "সন্ধ্যা ছয়টায়", highlight: "ছয়টায়", stat: { value: "১০ জানুয়ারি", label: "" }, icon: "calendar-days", transition: "liquid" },
        { at: "থাকবে গান", layout: "feature-grid", headline: "যা যা থাকবে", highlight: "থাকবে", items: ["গান", "ভালো খাবার", "পুরোনো বন্ধুরা"], itemIcons: ["music", "utensils", "users"], icon: "party-popper", transition: "iris" },
        { at: "ঠিকানা, কমিউনিটি", layout: "hero-title", headline: "কমিউনিটি হল, দ্বিতীয় তলা", subtitle: "পরিবারকে সঙ্গে আনবেন", highlight: "কমিউনিটি হল", icon: "map-pin", transition: "slide-up" },
        { at: "এই সপ্তাহেই", layout: "cta", headline: "আসন রেখে দেব?", highlight: "আসন", button: "এই সপ্তাহে জানান", icon: "armchair", transition: "liquid" },
      ],
    },
  },
  {
    id: "daily-motivation", kind: "story", themeId: "cinematic-film", music: "epic", captions: "reveal", energy: "calm", cover: 1,
    blurb: { en: "A quiet, filmic pep talk for the end of a hard day.", bn: "কঠিন দিনের শেষে সিনেমার মতো শান্ত কিছু কথা।" },
    en: {
      name: "One more step",
      script: `Some days, nothing goes right. You try, and it still falls apart. But look back for a second. You have made it through every hard day so far. Every single one of them. Slow progress is still progress. So rest if you need to, then take one more step. Tomorrow is waiting for you.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Some days, nothing goes right", highlight: "nothing", icon: "cloud-rain" },
        { at: "But look", layout: "hero-title", headline: "But look back for a second", highlight: "look back", icon: "eye", transition: "fade" },
        { at: "You have", layout: "progress-ring", headline: "of your hard days, behind you", highlight: "behind you", stat: { value: "100%", label: "" }, icon: "mountain", transition: "flash" },
        { at: "Slow progress", layout: "quote", headline: "Slow progress is still progress", highlight: "still progress", icon: "footprints", transition: "fade" },
        { at: "So rest", layout: "kinetic-text", headline: "Rest, then take one more step", highlight: "one more step", icon: "footprints", transition: "fade" },
        { at: "Tomorrow is", layout: "hero-title", headline: "Tomorrow is waiting for you", highlight: "Tomorrow", icon: "sunrise", transition: "flash" },
      ],
    },
    bn: {
      name: "আরেকটি পদক্ষেপ",
      script: `কোনো কোনো দিন কিছুই ঠিকমতো হয় না। চেষ্টা করেন, তবু সব এলোমেলো হয়ে যায়। একবার পেছনে তাকিয়ে দেখুন। আজ পর্যন্ত প্রতিটি কঠিন দিন আপনি পার করেছেন। একটিও বাদ যায়নি। ধীরে এগোনোও কিন্তু এগোনো। দরকার হলে বিশ্রাম নিন, তারপর আরেকটি পদক্ষেপ নিন। আগামীকাল আপনার অপেক্ষায় আছে।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "কোনো দিন কিছুই ঠিক হয় না", highlight: "কিছুই", icon: "cloud-rain" },
        { at: "একবার পেছনে", layout: "hero-title", headline: "একবার পেছনে তাকিয়ে দেখুন", highlight: "পেছনে", icon: "eye", transition: "fade" },
        { at: "আজ পর্যন্ত", layout: "progress-ring", headline: "কঠিন দিন আপনি পার করেছেন", highlight: "পার করেছেন", stat: { value: "১০০%", label: "" }, icon: "mountain", transition: "flash" },
        { at: "ধীরে এগোনোও", layout: "quote", headline: "ধীরে এগোনোও এগোনো", highlight: "ধীরে", icon: "footprints", transition: "fade" },
        { at: "দরকার হলে", layout: "kinetic-text", headline: "তারপর আরেকটি পদক্ষেপ", highlight: "আরেকটি পদক্ষেপ", icon: "footprints", transition: "fade" },
        { at: "আগামীকাল আপনার", layout: "hero-title", headline: "আগামীকাল আপনার অপেক্ষায়", highlight: "আগামীকাল", icon: "sunrise", transition: "flash" },
      ],
    },
  },
  {
    id: "study-smarter", kind: "learning", themeId: "swiss-modern", music: "focus", captions: "boxed", energy: "lively", cover: 0,
    blurb: { en: "A crisp lesson: what does not work, what does, and how to begin.", bn: "ঝরঝরে পাঠ: কী কাজে আসে না, কী আসে, শুরু কীভাবে।" },
    en: {
      name: "Study smarter",
      script: `Reading your notes again and again feels useful. But it is one of the weaker ways to study. Do this instead. Close the book and test yourself. Spread your practice over several days. Explain the idea in your own words. Testing yourself beats reading again. Learning research keeps finding this. Try it before your next exam. Follow for more study tips.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Stop reading your notes again", highlight: "again", icon: "book-open" },
        { at: "But it", layout: "comparison", headline: "Same hour, different result", highlight: "different", comparison: { leftTitle: "Reading again", leftItems: ["Feels useful"], rightTitle: "Testing yourself", rightItems: ["Helps you remember"] }, icon: "scale", transition: "push" },
        { at: "Close the", layout: "steps", headline: "Do this instead", highlight: "this", items: ["Test yourself", "Spread your practice", "Explain it in your own words"], icon: "list-ordered", transition: "push" },
        { at: "Testing yourself", layout: "quote", headline: "Testing yourself beats reading again", highlight: "beats", attribution: "What learning research finds", icon: "brain", transition: "panels" },
        { at: "Try it", layout: "cta", headline: "Try it before your next exam", highlight: "next exam", button: "Follow for more", icon: "graduation-cap", transition: "push" },
      ],
    },
    bn: {
      name: "বুদ্ধি করে পড়া",
      script: `নোট বারবার পড়লে মনে হয় পড়া হচ্ছে। কিন্তু এটা শেখার দুর্বল উপায়গুলোর একটি। এর বদলে তিনটি কাজ করুন। বই বন্ধ করে নিজেকে পরীক্ষা করুন। কয়েক দিনে ভাগ করে অনুশীলন করুন। নিজের ভাষায় বুঝিয়ে বলুন। বারবার পড়ার চেয়ে নিজেকে যাচাই করা ভালো। শেখা নিয়ে গবেষণায় বারবার এটাই দেখা গেছে। পরের পরীক্ষার আগে চেষ্টা করুন। আরও টিপস পেতে ফলো করুন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "নোট বারবার পড়া থামান", highlight: "থামান", icon: "book-open" },
        { at: "কিন্তু এটা", layout: "comparison", headline: "একই সময়, ভিন্ন ফল", highlight: "ভিন্ন ফল", comparison: { leftTitle: "বারবার পড়া", leftItems: ["মনে হয় কাজ হচ্ছে"], rightTitle: "নিজেকে যাচাই", rightItems: ["মনে থাকে বেশি"] }, icon: "scale", transition: "push" },
        { at: "বই বন্ধ", layout: "steps", headline: "এর বদলে যা করবেন", highlight: "করবেন", items: ["নিজেকে পরীক্ষা করুন", "ভাগ করে অনুশীলন করুন", "নিজের ভাষায় বুঝিয়ে বলুন"], icon: "list-ordered", transition: "push" },
        { at: "বারবার পড়ার", layout: "quote", headline: "পড়ার চেয়ে যাচাই ভালো", highlight: "যাচাই", attribution: "শেখা নিয়ে গবেষণা যা বলে", icon: "brain", transition: "panels" },
        { at: "পরের পরীক্ষার", layout: "cta", headline: "পরের পরীক্ষার আগে চেষ্টা করুন", highlight: "পরীক্ষার আগে", button: "ফলো করুন", icon: "graduation-cap", transition: "push" },
      ],
    },
  },
  {
    id: "match-day", kind: "social", themeId: "sports-hype", music: "epic", captions: "pop", energy: "max", cover: 3,
    blurb: { en: "Build the noise before a game and let fans vote.", bn: "খেলার আগে উত্তেজনা বাড়ান, দর্শকের ভোট নিন।" },
    en: {
      name: "Match day",
      script: `It is match day. Two teams, one trophy, ninety minutes. Our side comes in with five wins in a row. Fast on the wings, strong at the back, calm in front of goal. But the other side never gives up. Who takes it tonight: the home team, the away team or a draw? Drop your score below. Kick off is at eight.`,
      scenes: [
        { at: "", layout: "kinetic-text", headline: "It is match day", highlight: "match trophy", icon: "trophy" },
        { at: "Our side", layout: "big-stat", headline: "wins in a row", highlight: "in a row", stat: { value: "5", label: "" }, icon: "flame", transition: "whip" },
        { at: "Fast on", layout: "bullet-list", headline: "Why we can win", highlight: "win", items: ["Fast on the wings", "Strong at the back", "Calm in front of goal"], icon: "shield", transition: "whip" },
        { at: "But the", layout: "hero-title", headline: "The other side never gives up", highlight: "never gives up", icon: "swords", transition: "flash" },
        { at: "Who takes", layout: "quiz", headline: "Who takes it tonight?", highlight: "tonight", items: ["Home team", "Away team", "A draw"], icon: "circle-question-mark", transition: "whip" },
        { at: "Drop your", layout: "cta", headline: "Kick off is at eight", highlight: "eight", button: "Drop your score", icon: "alarm-clock", transition: "whip" },
      ],
    },
    bn: {
      name: "খেলার দিন",
      script: `আজ খেলার দিন। দুই দল, এক ট্রফি, নব্বই মিনিট। টানা পাঁচ ম্যাচ জিতে মাঠে নামছে আমাদের দল। আক্রমণে গতি, রক্ষণে শক্তি, গোলের সামনে ঠান্ডা মাথা। কিন্তু প্রতিপক্ষও হাল ছাড়ে না। আজ জিতবে কে: আমাদের দল, প্রতিপক্ষ নাকি ড্র? নিচে আপনার স্কোর লিখুন। খেলা শুরু রাত আটটায়।`,
      scenes: [
        { at: "", layout: "kinetic-text", headline: "আজ খেলার দিন", highlight: "খেলার ট্রফি", icon: "trophy" },
        { at: "টানা পাঁচ", layout: "big-stat", headline: "ম্যাচে টানা জয়", highlight: "টানা জয়", stat: { value: "৫", label: "" }, icon: "flame", transition: "whip" },
        { at: "আক্রমণে গতি", layout: "bullet-list", headline: "কেন আমরা জিততে পারি", highlight: "জিততে", items: ["আক্রমণে গতি", "রক্ষণে শক্তি", "গোলের সামনে ঠান্ডা মাথা"], icon: "shield", transition: "whip" },
        { at: "কিন্তু প্রতিপক্ষও", layout: "hero-title", headline: "প্রতিপক্ষও হাল ছাড়ে না", highlight: "হাল ছাড়ে না", icon: "swords", transition: "flash" },
        { at: "আজ জিতবে", layout: "quiz", headline: "আজ জিতবে কে?", highlight: "জিতবে", items: ["আমাদের দল", "প্রতিপক্ষ", "ড্র"], icon: "circle-question-mark", transition: "whip" },
        { at: "নিচে আপনার", layout: "cta", headline: "খেলা শুরু রাত আটটায়", highlight: "রাত আটটায়", button: "স্কোর লিখুন", icon: "alarm-clock", transition: "whip" },
      ],
    },
  },
  {
    id: "tech-explainer", kind: "learning", themeId: "aurora-flow", music: "focus", captions: "glow", energy: "lively", cover: 1,
    blurb: { en: "Explain one hard idea simply. This one explains AI.", bn: "একটি কঠিন বিষয় সহজে বোঝান। এখানে বিষয় AI।" },
    en: {
      name: "What is AI, really?",
      script: `What is artificial intelligence, really? It is software that learns patterns from examples. Show it thousands of cat photos, and it learns what a cat looks like. It does not think like a person. It makes a good guess, very fast. That is why it can be wrong. So use it like a quick assistant, and check the important things yourself. Follow for simple tech explainers.`,
      scenes: [
        { at: "", layout: "question-hook", headline: "What is AI, really?", highlight: "really", icon: "cpu" },
        { at: "It is", layout: "hero-title", headline: "Software that learns from examples", highlight: "learns", icon: "brain", transition: "liquid" },
        { at: "Show it", layout: "chat-bubble", headline: "After thousands of cat photos", highlight: "cat photos", messages: [{ from: "me", text: "Is this a cat?" }, { from: "them", text: "Very likely, yes." }], icon: "cat", transition: "iris" },
        { at: "It does", layout: "myth-fact", headline: "", comparison: { leftTitle: "It thinks like a person", rightTitle: "It makes a good guess, very fast" }, icon: "scale", transition: "liquid" },
        { at: "That is", layout: "hero-title", headline: "So it can be wrong", highlight: "wrong", icon: "triangle-alert", transition: "glitch" },
        { at: "So use", layout: "steps", headline: "How to use it well", highlight: "well", items: ["Use it like a quick assistant", "Check the important things"], icon: "list-checks", transition: "liquid" },
        { at: "Follow for", layout: "cta", headline: "Tech, made simple", highlight: "simple", button: "Follow for more", icon: "bell", transition: "iris" },
      ],
    },
    bn: {
      name: "AI আসলে কী?",
      script: `কৃত্রিম বুদ্ধিমত্তা আসলে কী? এটি এমন সফটওয়্যার, যা উদাহরণ দেখে শেখে। হাজার হাজার বিড়ালের ছবি দেখালে, সে শিখে যায় বিড়াল দেখতে কেমন। কিন্তু সে মানুষের মতো ভাবে না। খুব দ্রুত ভালো একটা অনুমান করে। তাই তার ভুলও হতে পারে। একে চটপটে সহকারীর মতো ব্যবহার করুন, আর জরুরি বিষয় নিজে যাচাই করুন। সহজ ভাষায় প্রযুক্তি জানতে ফলো করুন।`,
      scenes: [
        { at: "", layout: "question-hook", headline: "AI আসলে কী?", highlight: "আসলে", icon: "cpu" },
        { at: "এটি এমন", layout: "hero-title", headline: "উদাহরণ দেখে শেখা সফটওয়্যার", highlight: "শেখা", icon: "brain", transition: "liquid" },
        { at: "হাজার হাজার", layout: "chat-bubble", headline: "হাজার বিড়ালের ছবি দেখার পর", highlight: "বিড়ালের ছবি", messages: [{ from: "me", text: "এটা কি বিড়াল?" }, { from: "them", text: "খুব সম্ভবত, হ্যাঁ।" }], icon: "cat", transition: "iris" },
        { at: "কিন্তু সে", layout: "myth-fact", headline: "", comparison: { leftTitle: "মানুষের মতো ভাবে", rightTitle: "দ্রুত ভালো অনুমান করে" }, icon: "scale", transition: "liquid" },
        { at: "তাই তার", layout: "hero-title", headline: "তাই ভুলও হতে পারে", highlight: "ভুলও", icon: "triangle-alert", transition: "glitch" },
        { at: "একে চটপটে", layout: "steps", headline: "যেভাবে ব্যবহার করবেন", highlight: "ব্যবহার", items: ["চটপটে সহকারীর মতো কাজে লাগান", "জরুরি বিষয় নিজে যাচাই করুন"], icon: "list-checks", transition: "liquid" },
        { at: "সহজ ভাষায়", layout: "cta", headline: "প্রযুক্তি, সহজ ভাষায়", highlight: "সহজ ভাষায়", button: "ফলো করুন", icon: "bell", transition: "iris" },
      ],
    },
  },
  {
    id: "eid-greeting", kind: "occasion", themeId: "serene-geometric", music: "calm", captions: "classic", energy: "calm", cover: 0,
    blurb: { en: "A graceful Eid wish from your family, shop or team.", bn: "পরিবার, দোকান বা দলের পক্ষ থেকে ঈদের শুভেচ্ছা।" },
    en: {
      name: "Eid greeting",
      script: `Eid Mubarak to you and your family. May your home be full of light, laughter and good food. Today, forgive, embrace and begin again. Remember the ones who are far away. Give them a call today. From our family to yours, Eid Mubarak.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Eid Mubarak", subtitle: "To you and your family", highlight: "Mubarak", icon: "moon-star" },
        { at: "May your", layout: "feature-grid", headline: "May your home be full of", highlight: "full", items: ["Light", "Laughter", "Good food"], itemIcons: ["lamp", "smile", "utensils"], icon: "house", transition: "iris" },
        { at: "Today, forgive", layout: "kinetic-text", headline: "Forgive, embrace, begin again", highlight: "begin again", icon: "heart-handshake", transition: "fade" },
        { at: "Remember the", layout: "chat-bubble", headline: "Call someone far away", highlight: "far away", messages: [{ from: "me", text: "Eid Mubarak, Ma!" }, { from: "them", text: "Eid Mubarak, my dear." }], icon: "phone", transition: "slide-up" },
        { at: "From our", layout: "hero-title", headline: "From our family to yours", subtitle: "Eid Mubarak", highlight: "yours", icon: "gift", transition: "iris" },
      ],
    },
    bn: {
      name: "ঈদের শুভেচ্ছা",
      script: `আপনাকে ও আপনার পরিবারকে ঈদ মোবারক। আপনার ঘর ভরে উঠুক আলো, হাসি আর মজার খাবারে। আজ ক্ষমা করুন, বুকে টেনে নিন, নতুন করে শুরু করুন। যাঁরা দূরে আছেন, তাঁদের মনে করুন। আজই একটা ফোন দিন। আমাদের পরিবার থেকে আপনার পরিবারকে, ঈদ মোবারক।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "ঈদ মোবারক", subtitle: "আপনাকে ও আপনার পরিবারকে", highlight: "মোবারক", icon: "moon-star" },
        { at: "আপনার ঘর", layout: "feature-grid", headline: "আপনার ঘর ভরে উঠুক", highlight: "ভরে উঠুক", items: ["আলো", "হাসি", "মজার খাবার"], itemIcons: ["lamp", "smile", "utensils"], icon: "house", transition: "iris" },
        { at: "আজ ক্ষমা", layout: "kinetic-text", headline: "নতুন করে শুরু করুন", highlight: "নতুন শুরু", icon: "heart-handshake", transition: "fade" },
        { at: "যাঁরা দূরে", layout: "chat-bubble", headline: "দূরের মানুষকে ফোন দিন", highlight: "ফোন", messages: [{ from: "me", text: "ঈদ মোবারক, মা!" }, { from: "them", text: "ঈদ মোবারক, সোনা।" }], icon: "phone", transition: "slide-up" },
        { at: "আমাদের পরিবার", layout: "hero-title", headline: "আমাদের পরিবার থেকে আপনাকে", subtitle: "ঈদ মোবারক", highlight: "আপনাকে", icon: "gift", transition: "iris" },
      ],
    },
  },
  {
    id: "we-are-hiring", kind: "business", themeId: "bento-board", music: "uplift", captions: "pill", energy: "lively", cover: 1,
    blurb: { en: "A friendly job post: the role, the perks and how to apply.", bn: "বন্ধুসুলভ চাকরির পোস্ট: পদ, সুবিধা আর আবেদনের নিয়ম।" },
    en: {
      name: "We are hiring",
      script: `We are hiring. Are you a designer who loves clean work? You can work from anywhere, choose your hours and learn every week. Applying takes three steps. Send your portfolio. Have a short call with us. Do one small paid task. Applications close at the end of this month. Send yours today.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "We are hiring a designer", highlight: "hiring", icon: "briefcase-business" },
        { at: "You can", layout: "feature-grid", headline: "What you get", highlight: "you", items: ["Work from anywhere", "Choose your hours", "Learn every week"], itemIcons: ["globe", "clock", "graduation-cap"], icon: "gift", transition: "push" },
        { at: "Applying takes", layout: "steps", headline: "How to apply", highlight: "apply", items: ["Send your portfolio", "Have a short call", "Do one small paid task"], icon: "list-ordered", transition: "push" },
        { at: "Applications close", layout: "hero-title", headline: "Open until the end of the month", highlight: "end of the month", icon: "calendar-days", transition: "tiles" },
        { at: "Send yours", layout: "cta", headline: "Send yours today", highlight: "today", button: "Apply now", icon: "send", transition: "push" },
      ],
    },
    bn: {
      name: "নিয়োগ চলছে",
      script: `আমরা লোক নিচ্ছি। আপনি কি পরিচ্ছন্ন কাজ ভালোবাসেন এমন ডিজাইনার? কাজ করা যাবে যেকোনো জায়গা থেকে, সময় বেছে নেবেন নিজে, আর শিখবেন প্রতি সপ্তাহে। আবেদন মাত্র তিন ধাপে। আপনার পোর্টফোলিও পাঠান। আমাদের সঙ্গে অল্প কথা বলুন। ছোট একটি কাজ করুন, পারিশ্রমিকসহ। আবেদন চলবে এই মাসের শেষ পর্যন্ত। আজই পাঠিয়ে দিন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "ডিজাইনার নিয়োগ চলছে", highlight: "নিয়োগ", icon: "briefcase-business" },
        { at: "কাজ করা", layout: "feature-grid", headline: "যা যা পাবেন", highlight: "পাবেন", items: ["যেকোনো জায়গা থেকে কাজ", "নিজের পছন্দের সময়", "প্রতি সপ্তাহে শেখা"], itemIcons: ["globe", "clock", "graduation-cap"], icon: "gift", transition: "push" },
        { at: "আবেদন মাত্র", layout: "steps", headline: "যেভাবে আবেদন করবেন", highlight: "আবেদন", items: ["পোর্টফোলিও পাঠান", "অল্প কথা বলুন", "ছোট একটি কাজ, পারিশ্রমিকসহ"], icon: "list-ordered", transition: "push" },
        { at: "আবেদন চলবে", layout: "hero-title", headline: "সময় মাসের শেষ পর্যন্ত", highlight: "মাসের শেষ", icon: "calendar-days", transition: "tiles" },
        { at: "আজই পাঠিয়ে", layout: "cta", headline: "আজই পাঠিয়ে দিন", highlight: "আজই", button: "আবেদন করুন", icon: "send", transition: "push" },
      ],
    },
  },
];

/** Newest first. */
export const TEMPLATES: Template[] = [...SPACE_TEMPLATES, ...PLAY_TEMPLATES, ...CLASSIC];

interface Own {
  handle?: string;
  accent?: string | null;
  logoId?: string | null;
  aspect?: Aspect;
}

function make(t: Template, lang: Lang, id: string, prefix: string, patch: Own = {}): VideoProject {
  const cut = t[lang];
  const { words, duration } = timeFromScript(cut.script);
  const mix: Partial<AudioMix> = { music: t.music, musicVolume: 0.45, sfx: true, sfxVolume: 0.45 };
  return blankProject({
    id, name: cut.name, language: lang, aspect: patch.aspect ?? "9:16", themeId: t.themeId, script: cut.script, timedFor: `none|${cut.script}`,
    words, duration, scenes: build(words, duration, cut.scenes, prefix),
    options: { captionStyle: t.captions, energy: t.energy, handle: patch.handle ?? "", accent: patch.accent ?? null, logoId: patch.logoId ?? null },
    mix, step: 4,
  });
}

const previews = new Map<string, VideoProject>();
/** The template as it plays on cards. Built once per language. */
export function templatePreview(t: Template, lang: Lang): VideoProject {
  const key = `${t.id}|${lang}`;
  let p = previews.get(key);
  if (!p) previews.set(key, (p = make(t, lang, `template-${key}`, `tpl_${t.id}_${lang}`)));
  return p;
}

/** Near the end of the cover scene, when everything in it has arrived. */
export function coverTime(t: Template, lang: Lang): number {
  const s = templatePreview(t, lang).scenes[t.cover];
  return Math.max(s.start, s.end - 0.3);
}

/** A fresh copy that belongs to the user. */
export const projectFromTemplate = (t: Template, lang: Lang, patch: Own = {}): VideoProject => make(t, lang, uid("pr"), uid("sc"), patch);

/** The shape a template shows itself in. A wall of identical cards is hard to look at. */
const SHAPES: Aspect[] = ["9:16", "1:1", "9:16", "16:9", "9:16", "9:16", "1:1", "16:9", "9:16", "1:1"];
export const shapeOf = (t: Template): Aspect => SHAPES[TEMPLATES.indexOf(t) % SHAPES.length];

export const getTemplate = (id: string | null) => TEMPLATES.find((t) => t.id === id);
