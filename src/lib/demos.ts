import { timeFromScript } from "./audio/align";
import { build } from "./drafts";
import { toBnDigits } from "./format";
import { pickIcon } from "./iconWords";
import { blankProject, SceneSchema, type Aspect, type Scene, type TransitionKind, type VideoProject } from "./schema";
import type { ThemeConfig } from "./themes/types";

const EN_SCRIPT = `Can you really focus for three hours straight? Most of us cannot. Attention fades, and that is normal. So try the Pomodoro method. It began in the late 1980s, with a kitchen timer shaped like a tomato. Work for 25 minutes, then rest for five. Pick one task. Set the timer. Work until it rings. Take a short break. After four rounds, take a longer break, about twenty minutes. Long marathons leave you drained. Short sprints leave you ready for more. Start with one round today. Follow for more simple ideas.`;

const BN_SCRIPT = `২১শে ফেব্রুয়ারি কেন এত বিশেষ একটি দিন? ১৯৫২ সালের এই দিনে ঢাকার রাজপথে নেমেছিলেন ছাত্ররা। তাঁদের দাবি ছিল একটাই, রাষ্ট্রভাষা বাংলা চাই। ভাষার জন্য প্রাণ দিলেন রফিক, জব্বার, বরকত, সালামসহ আরও অনেকে। ১৯৫৬ সালে বাংলা পেল রাষ্ট্রভাষার সাংবিধানিক স্বীকৃতি। ১৯৯৯ সালে ইউনেস্কো দিনটিকে আন্তর্জাতিক মাতৃভাষা দিবস ঘোষণা করে। আজ সারা বিশ্বে দিনটি শ্রদ্ধার সঙ্গে পালিত হয়। আপনার মাতৃভাষায় আজ কাকে ভালোবাসার কথা বলবেন? ভাষার আরও গল্প জানতে আমাদের সঙ্গে থাকুন।`;

function englishDemo(): VideoProject {
  const { words, duration } = timeFromScript(EN_SCRIPT);
  const scenes = build(words, duration, [
    { at: "", layout: "question-hook", headline: "Can you focus for three hours straight?", highlight: "three hours", icon: "brain", transition: "fade" },
    { at: "Most of", layout: "kinetic-text", headline: "Attention fades. That is normal.", highlight: "fades normal", icon: "battery-low", transition: "zoom-pop" },
    { at: "So try", layout: "search-bar", headline: "So try this instead", subtitle: "pomodoro method", highlight: "this", items: ["pomodoro timer", "pomodoro for students", "pomodoro 25 5"], icon: "search", transition: "slide-up" },
    { at: "It began", layout: "hero-title", headline: "It began with a tomato timer", subtitle: "Francesco Cirillo, late 1980s", highlight: "tomato timer", icon: "timer", transition: "wipe" },
    { at: "Work for", layout: "big-stat", headline: "minutes of work, then five of rest", highlight: "five", stat: { value: "25", label: "" }, icon: "hourglass", transition: "zoom-pop" },
    { at: "Pick one", layout: "steps", headline: "One round, four steps", highlight: "four steps", items: ["Pick one task", "Set the timer", "Work until it rings", "Take a short break"], icon: "list-checks", transition: "slide-left" },
    { at: "After four", layout: "bar-chart", headline: "After four rounds, rest longer", highlight: "longer", unit: "min", bars: [{ label: "Focus", value: 25 }, { label: "Short break", value: 5 }, { label: "Long break", value: 20 }], icon: "coffee", transition: "slide-up" },
    { at: "Long marathons", layout: "comparison", headline: "Marathon or sprint?", highlight: "sprint", comparison: { leftTitle: "Long marathon", leftItems: ["Leaves you drained"], rightTitle: "Short sprints", rightItems: ["Leave you ready for more"] }, icon: "scale", transition: "iris" },
    { at: "Start with", layout: "cta", headline: "Start with one round today", highlight: "one round", button: "Follow for more", icon: "rocket", transition: "zoom-pop" },
  ], "demo_en");
  return blankProject({
    id: "demo-en", name: "The 25-minute focus trick", language: "en", aspect: "9:16", themeId: "kinetic-poster", script: EN_SCRIPT, timedFor: `none|${EN_SCRIPT}`, words, duration, scenes,
    options: { captions: true, captionStyle: "karaoke", particles: true, progressBar: true, waveform: false, handle: "@yourchannel", logoId: null, accent: null },
    mix: { voiceVolume: 1, polish: true, music: "uplift", musicVolume: 0.5, ducking: true, sfx: true, sfxVolume: 0.5 },
    step: 4, isDemo: true,
  });
}

function banglaDemo(): VideoProject {
  const { words, duration } = timeFromScript(BN_SCRIPT);
  const scenes = build(words, duration, [
    { at: "", layout: "question-hook", headline: "২১শে ফেব্রুয়ারি কেন এত বিশেষ?", highlight: "বিশেষ", icon: "calendar-heart", transition: "fade" },
    { at: "১৯৫২ সালের", layout: "big-stat", headline: "ঢাকার রাজপথে নেমেছিলেন ছাত্ররা", highlight: "রাজপথে", stat: { value: "১৯৫২", label: "" }, icon: "landmark", transition: "zoom-pop" },
    { at: "তাঁদের দাবি", layout: "quote", headline: "রাষ্ট্রভাষা বাংলা চাই", highlight: "বাংলা", attribution: "ভাষা আন্দোলন, ১৯৫২", icon: "megaphone", transition: "wipe" },
    { at: "ভাষার জন্য", layout: "bullet-list", headline: "ভাষার জন্য প্রাণ দিলেন", highlight: "প্রাণ", items: ["রফিক", "জব্বার", "বরকত", "সালাম ও আরও অনেকে"], icon: "flower", transition: "slide-up" },
    { at: "১৯৫৬ সালে", layout: "steps", headline: "সংগ্রাম থেকে স্বীকৃতি", highlight: "স্বীকৃতি", items: ["১৯৫২: ভাষা আন্দোলন", "১৯৫৬: সংবিধানে রাষ্ট্রভাষা বাংলা", "১৯৯৯: ইউনেস্কোর ঘোষণা"], icon: "scroll-text", transition: "slide-left" },
    { at: "আজ সারা", layout: "hero-title", headline: "আন্তর্জাতিক মাতৃভাষা দিবস", subtitle: "সারা বিশ্বে শ্রদ্ধার সঙ্গে পালিত", highlight: "মাতৃভাষা", icon: "globe", transition: "iris" },
    { at: "আপনার মাতৃভাষায়", layout: "chat-bubble", headline: "আজ মাতৃভাষায় বলুন", highlight: "মাতৃভাষায়", messages: [{ from: "them", text: "আজ কাকে ভালোবাসার কথা বলবেন?" }, { from: "me", text: "মাকে। বাংলায়।" }], icon: "message-circle-heart", transition: "slide-up" },
    { at: "ভাষার আরও", layout: "cta", headline: "ভাষার আরও গল্প জানতে সঙ্গে থাকুন", highlight: "সঙ্গে থাকুন", button: "ফলো করুন", icon: "book-heart", transition: "zoom-pop" },
  ], "demo_bn");
  return blankProject({
    id: "demo-bn", name: "একুশে ফেব্রুয়ারি: ভাষার গল্প", language: "bn", aspect: "9:16", themeId: "national-heritage", script: BN_SCRIPT, timedFor: `none|${BN_SCRIPT}`, words, duration, scenes,
    options: { captions: true, captionStyle: "pill", particles: true, progressBar: true, waveform: false, handle: "@আপনার_চ্যানেল", logoId: null, accent: null },
    mix: { voiceVolume: 1, polish: true, music: "calm", musicVolume: 0.55, ducking: true, sfx: true, sfxVolume: 0.4 },
    step: 4, isDemo: true,
  });
}

let demos: VideoProject[] | null = null;
export const demoProjects = (): VideoProject[] => (demos ??= [englishDemo(), banglaDemo()]);

/* ------------------------------------------------------- theme previews */

const MORE: Record<"en" | "bn", Partial<Record<Scene["layout"], string[]>>> = {
  en: {
    "feature-grid": ["Quick to learn", "Works on every phone", "Private and safe", "Free to use"],
    timeline: ["1998: A small idea", "2010: The first team", "2026: Loved everywhere"],
    notifications: ["Your order is on the way", "Mum sent you a photo", "Meeting moved to 4 PM"],
    quiz: ["Mars", "Jupiter", "Venus"],
    choice: ["Learn something new", "Make something", "Take a break"],
    "flip-cards": ["What is a photon?", "Why is the sky blue?", "How fast is light?"],
    "price-card": ["Unlimited projects", "Every theme", "Friendly support"],
    wheel: ["10% off", "Free delivery", "A small gift", "One more try"],
    "gift-box": ["A day off", "Your favourite cake", "A long walk"],
    carousel: ["Plan", "Make", "Share", "Rest"],
    cube: ["Fast", "Light", "Strong", "Yours"],
  },
  bn: {
    "feature-grid": ["শেখা সহজ", "সব ফোনে চলে", "নিরাপদ ও গোপন", "ব্যবহার ফ্রি"],
    timeline: ["১৯৯৮: ছোট্ট একটি ভাবনা", "২০১০: প্রথম দল", "২০২৬: সবার প্রিয়"],
    notifications: ["আপনার অর্ডার আসছে", "মা একটি ছবি পাঠিয়েছেন", "মিটিং বিকেল ৪টায়"],
    quiz: ["মঙ্গল", "বৃহস্পতি", "শুক্র"],
    choice: ["নতুন কিছু শিখি", "কিছু বানাই", "একটু বিশ্রাম নিই"],
    "flip-cards": ["ফোটন কী?", "আকাশ নীল কেন?", "আলো কত দ্রুত চলে?"],
    "price-card": ["যত খুশি প্রজেক্ট", "সব থিম", "আন্তরিক সহায়তা"],
    wheel: ["১০% ছাড়", "ফ্রি ডেলিভারি", "ছোট্ট উপহার", "আরেকবার চেষ্টা"],
    "gift-box": ["একদিনের ছুটি", "পছন্দের কেক", "লম্বা একটা হাঁটা"],
    carousel: ["ভাবুন", "বানান", "শেয়ার করুন", "বিশ্রাম নিন"],
    cube: ["দ্রুত", "হালকা", "মজবুত", "আপনার"],
  },
};

const BACKS: Record<"en" | "bn", Partial<Record<Scene["layout"], string[]>>> = {
  en: {
    "flip-cards": ["The smallest piece of light", "Air scatters blue light the most", "About 300,000 km a second"],
    carousel: ["Write it down first", "Start with something small", "Let others see it", "Then begin again"],
    cube: ["Ready in one minute", "Only 90 grams", "Made to last", "In five colours"],
  },
  bn: {
    "flip-cards": ["আলোর ক্ষুদ্রতম কণা", "বাতাস নীল আলো বেশি ছড়ায়", "সেকেন্ডে প্রায় ৩ লাখ কিমি"],
    carousel: ["আগে লিখে ফেলুন", "ছোট কিছু দিয়ে শুরু করুন", "অন্যদেরও দেখান", "তারপর আবার শুরু"],
    cube: ["এক মিনিটেই তৈরি", "মাত্র ৯০ গ্রাম", "অনেক দিন টেকে", "পাঁচটি রঙে"],
  },
};

/** The first sentence of a script, for previews. */
export const opening = (script: string) => (script.trim().match(/^[^.!?।\n]{2,90}[.!?।]?/)?.[0] ?? "").trim();

/** Any sentence as a short clip, in any theme. The same words can be a title, a quote, a chat or a search. */
export function sentenceClip(raw: string, theme: ThemeConfig, aspect: Aspect, layout: Scene["layout"] = "hero-title"): VideoProject {
  const text = raw.replace(/\s+/g, " ").trim().slice(0, 160);
  const bn = hasBangla(text);
  const { words, duration } = timeFromScript(text);
  const plain = text.split(" ").map((w) => w.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, ""));
  // The longest word usually carries the meaning. With equal lengths, the later one wins.
  const highlight = plain.length > 1 ? plain.reduce((a, b) => (b.length >= a.length ? b : a), "") : "";
  const len = Math.max(4.6, duration + 0.8);
  const scene = SceneSchema.parse({
    id: `say_${theme.id}`, start: 0, end: len, layout, headline: text, highlight, icon: pickIcon(text, theme.sample.icon), transition: "cut",
    ...(layout === "search-bar" ? { headline: "", subtitle: text, items: [] } : {}),
    ...(layout === "chat-bubble" ? { headline: "", messages: [{ from: "them", text }, { from: "me", text: bn ? "একদম ঠিক!" : "Love it!" }] } : {}),
    ...(layout === "social-post" ? { attribution: bn ? "আপনি" : "You", subtitle: bn ? "এইমাত্র" : "Just now", stat: { value: bn ? "১,২৪০" : "1,240", label: "" } } : {}),
    ...(layout === "notifications" ? { headline: "", items: [text] } : {}),
  });
  return blankProject({
    id: `say-${theme.id}-${layout}`, name: text, language: bn ? "bn" : "en", aspect, themeId: theme.id, duration: len, scenes: [scene], words: layout === "kinetic-text" ? words : [],
    options: { captions: false, captionStyle: "karaoke", particles: true, progressBar: false, waveform: false, handle: "", logoId: null, accent: null },
  });
}
const hasBangla = (s: string) => /[\u0980-\u09FF]/.test(s);

const samples = new Map<string, VideoProject>();

/** A five-second scene that shows a theme at its best, used on cards and in the gallery. */
export function themeSample(theme: ThemeConfig, lang: "en" | "bn", aspect: Aspect = "9:16", layout?: Scene["layout"], cut?: TransitionKind): VideoProject {
  const kind = layout ?? theme.sample.layout;
  const key = `${theme.id}|${lang}|${aspect}|${kind}|${cut ?? ""}`;
  const hit = samples.get(key);
  if (hit) return hit;
  const bn = lang === "bn";
  const s = theme.sample[lang];
  const scene = SceneSchema.parse({
    id: `sample_${key}`, start: 0, end: 5, layout: kind, icon: theme.sample.icon, ...s,
    subtitle: s.subtitle || (kind === "search-bar" ? (bn ? "ভোরে ওঠার সহজ উপায়" : "how to wake up early") : ""),
    ...(kind === "countdown" || kind === "price-card" ? {} : { stat: { value: kind === "social-post" ? "" : bn ? toBnDigits(theme.sample.stat ?? "72%") : (theme.sample.stat ?? "72%"), label: "" } }),
    ...(kind === "quiz" ? { answer: 1 } : {}),
    ...(BACKS[lang][kind] ? { details: BACKS[lang][kind] } : {}),
    ...(kind === "wheel" ? { answer: 1 } : kind === "gift-box" ? { answer: 0 } : {}),
    ...(kind === "countdown" ? { stat: { value: bn ? "৩" : "3", label: "" }, subtitle: bn ? "প্রস্তুত তো?" : "Are you ready?" } : {}),
    ...(kind === "price-card" ? { stat: { value: bn ? "৳২৯৯" : "$9", label: bn ? "প্রতি মাসে" : "per month" } } : {}),
    items: MORE[lang][kind] ?? (bn ? ["আগে লক্ষ্য ঠিক করুন", "ছোট ছোট ভাগে কাজ করুন", "প্রতিদিন একটু এগোন"] : ["Pick one clear goal", "Break it into small parts", "Move a little every day"]),
    comparison: kind === "myth-fact" ? (bn ? { leftTitle: "বেশি চাপ মানেই বেশি কাজ", rightTitle: "ভালো বিশ্রামে কাজ ভালো হয়" } : { leftTitle: "More pressure means more work", rightTitle: "Good rest brings better work" }) : bn ? { leftTitle: "আগে", leftItems: ["এলোমেলো কাজ"], rightTitle: "পরে", rightItems: ["গোছানো দিন"] } : { leftTitle: "Before", leftItems: ["Scattered work"], rightTitle: "After", rightItems: ["A clear day"] },
    messages: bn ? [{ from: "them", text: "এটা কি সত্যিই কাজ করে?" }, { from: "me", text: "এক সপ্তাহ চেষ্টা করে দেখুন।" }] : [{ from: "them", text: "Does this really work?" }, { from: "me", text: "Try it for one week." }],
    bars: bn ? [{ label: "সোমবার", value: 32 }, { label: "বুধবার", value: 58 }, { label: "শুক্রবার", value: 84 }] : [{ label: "Monday", value: 32 }, { label: "Wednesday", value: 58 }, { label: "Friday", value: 84 }],
    attribution: kind === "quote" ? s.subtitle : kind === "social-post" ? (bn ? "আপনার নাম" : "Your name") : kind === "price-card" ? (bn ? "৳৪৯৯" : "$15") : "",
    button: bn ? "ফলো করুন" : "Follow for more",
  });
  // Trying out a transition needs something to change to.
  const next: Scene = { ...scene, id: `${scene.id}_b`, start: 2.2, end: 5, transition: cut ?? "fade", layout: "hero-title", icon: "sparkles", headline: bn ? "আর এভাবেই দৃশ্য বদলায়" : "And that is how it changes", subtitle: "", highlight: bn ? "বদলায়" : "changes" };
  const scenes = cut ? [{ ...scene, end: 2.2 }, next] : [scene];
  const project = blankProject({
    id: `sample-${key}`, name: theme.name[lang], language: lang, aspect, themeId: theme.id, duration: 5, scenes,
    options: { captions: false, captionStyle: "karaoke", particles: true, progressBar: false, waveform: false, handle: "", logoId: null, accent: null },
  });
  samples.set(key, project);
  return project;
}
