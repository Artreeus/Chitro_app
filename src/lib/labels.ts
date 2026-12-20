import { AlignLeft, BarChart3, BellRing, Box, ChartLine, CircleGauge, CircleHelp, Columns2, FlipHorizontal2, GalleryHorizontalEnd, Gift, Hash, Heart, LayoutGrid, ListChecks, ListOrdered, LoaderPinwheel, MessageCircle, Milestone, MousePointerClick, Quote, Scale, Search, Split, SquareSplitHorizontal, Tag, Timer, Trophy, Type, type LucideIcon } from "lucide-react";
import type { TemplateKind } from "./templates";
import type { Aspect, CaptionStyle, Energy, LayoutKind, MusicMood, TransitionKind } from "./schema";

type T = { en: string; bn: string };

export const LAYOUT_INFO: Record<LayoutKind, T & { icon: LucideIcon; color: string }> = {
  "hero-title": { en: "Big title", bn: "বড় শিরোনাম", icon: Type, color: "#7fb8ff" },
  "big-stat": { en: "Big number", bn: "বড় সংখ্যা", icon: Hash, color: "#ffb35c" },
  "bullet-list": { en: "List", bn: "তালিকা", icon: ListChecks, color: "#6fe0b4" },
  steps: { en: "Steps", bn: "ধাপ", icon: ListOrdered, color: "#4fd0d9" },
  comparison: { en: "Compare", bn: "তুলনা", icon: Columns2, color: "#ff9db1" },
  quote: { en: "Quote", bn: "উদ্ধৃতি", icon: Quote, color: "#c7a6ff" },
  "question-hook": { en: "Question", bn: "প্রশ্ন", icon: CircleHelp, color: "#f7e36a" },
  "kinetic-text": { en: "Word by word", bn: "শব্দে শব্দে", icon: AlignLeft, color: "#e2f46c" },
  "bar-chart": { en: "Bar chart", bn: "বার চার্ট", icon: BarChart3, color: "#ff8f73" },
  "chat-bubble": { en: "Chat", bn: "চ্যাট", icon: MessageCircle, color: "#8fe388" },
  "search-bar": { en: "Search", bn: "সার্চ", icon: Search, color: "#a9c7ff" },
  cta: { en: "Call to action", bn: "আহ্বান", icon: MousePointerClick, color: "#ffd166" },
  "feature-grid": { en: "Icon tiles", bn: "আইকন টাইল", icon: LayoutGrid, color: "#8fd3ff" },
  "progress-ring": { en: "Percent ring", bn: "শতাংশের রিং", icon: CircleGauge, color: "#ffb35c" },
  "line-chart": { en: "Line chart", bn: "লাইন চার্ট", icon: ChartLine, color: "#6fe0b4" },
  timeline: { en: "Timeline", bn: "সময়রেখা", icon: Milestone, color: "#c7a6ff" },
  notifications: { en: "Notifications", bn: "নোটিফিকেশন", icon: BellRing, color: "#ff9db1" },
  "social-post": { en: "Social post", bn: "সোশ্যাল পোস্ট", icon: Heart, color: "#ff8f73" },
  "myth-fact": { en: "Myth or fact", bn: "ভুল না ঠিক", icon: Scale, color: "#f7e36a" },
  quiz: { en: "Quiz", bn: "কুইজ", icon: Trophy, color: "#8fe388" },
  choice: { en: "Choose a path", bn: "পথ বাছাই", icon: Split, color: "#ffd166" },
  "flip-cards": { en: "Flip cards", bn: "উল্টানো কার্ড", icon: FlipHorizontal2, color: "#7fb8ff" },
  "before-after": { en: "Before, after", bn: "আগে ও পরে", icon: SquareSplitHorizontal, color: "#c7a6ff" },
  countdown: { en: "Countdown", bn: "কাউন্টডাউন", icon: Timer, color: "#ff8f73" },
  "price-card": { en: "Price card", bn: "দামের কার্ড", icon: Tag, color: "#6fe0b4" },
  wheel: { en: "Lucky wheel", bn: "ভাগ্যের চাকা", icon: LoaderPinwheel, color: "#ffb35c" },
  "gift-box": { en: "Gift boxes", bn: "উপহারের বাক্স", icon: Gift, color: "#ff9db1" },
  carousel: { en: "3D cards", bn: "থ্রিডি কার্ড", icon: GalleryHorizontalEnd, color: "#4fd0d9" },
  cube: { en: "3D cube", bn: "থ্রিডি কিউব", icon: Box, color: "#a9c7ff" },
};

export const TRANSITION_INFO: Record<TransitionKind, T> = {
  fade: { en: "Fade", bn: "ফেড" },
  "slide-up": { en: "Slide up", bn: "উপরে স্লাইড" },
  "zoom-pop": { en: "Zoom pop", bn: "জুম পপ" },
  wipe: { en: "Wipe", bn: "ওয়াইপ" },
  "slide-left": { en: "Slide left", bn: "বাঁয়ে স্লাইড" },
  iris: { en: "Iris", bn: "আইরিস" },
  push: { en: "Push", bn: "পুশ" },
  whip: { en: "Whip pan", bn: "হুইপ প্যান" },
  panels: { en: "Colour panels", bn: "রঙিন প্যানেল" },
  liquid: { en: "Liquid", bn: "লিকুইড" },
  split: { en: "Split", bn: "দুই ভাগ" },
  tiles: { en: "Tiles", bn: "টাইলস" },
  glitch: { en: "Glitch", bn: "গ্লিচ" },
  flash: { en: "Flash", bn: "ফ্ল্যাশ" },
  cut: { en: "Cut", bn: "সরাসরি" },
};

/** `shape` is what it looks like, the rest is where it belongs. */
export const ASPECT_INFO: Record<Aspect, T & { shape: T; size: string }> = {
  "9:16": { en: "Reels / Shorts", bn: "রিলস / শর্টস", shape: { en: "Tall", bn: "লম্বা" }, size: "1080 × 1920" },
  "16:9": { en: "YouTube", bn: "ইউটিউব", shape: { en: "Wide", bn: "চওড়া" }, size: "1920 × 1080" },
  "1:1": { en: "Facebook feed", bn: "ফেসবুক ফিড", shape: { en: "Square", bn: "চৌকো" }, size: "1080 × 1080" },
};

export const CAPTION_INFO: Record<CaptionStyle, T> = {
  karaoke: { en: "Karaoke", bn: "কারাওকে" },
  pill: { en: "Pill", bn: "পিল" },
  pop: { en: "Big pop", bn: "বড় পপ" },
  classic: { en: "Classic", bn: "ক্লাসিক" },
  reveal: { en: "Reveal", bn: "একে একে" },
  word: { en: "One word", bn: "এক শব্দ" },
  boxed: { en: "Word tiles", bn: "শব্দ টাইল" },
  glow: { en: "Glow", bn: "আভা" },
};

export const TEMPLATE_INFO: Record<TemplateKind, T> = {
  business: { en: "Business", bn: "ব্যবসা" },
  learning: { en: "Learning", bn: "শেখা" },
  social: { en: "Social", bn: "সোশ্যাল" },
  story: { en: "Story", bn: "গল্প" },
  occasion: { en: "Occasions", bn: "উপলক্ষ" },
};

export const ENERGY_INFO: Record<Energy, T> = {
  calm: { en: "Calm", bn: "শান্ত" },
  lively: { en: "Lively", bn: "প্রাণবন্ত" },
  max: { en: "Full energy", bn: "তুমুল" },
};

export const MUSIC_INFO: Record<MusicMood, T> = {
  none: { en: "No music", bn: "মিউজিক নেই" },
  calm: { en: "Calm", bn: "শান্ত" },
  uplift: { en: "Uplifting", bn: "উদ্দীপক" },
  focus: { en: "Focused", bn: "মনোযোগী" },
  epic: { en: "Epic", bn: "মহাকাব্যিক" },
  lofi: { en: "Lo-fi", bn: "লো-ফাই" },
  playful: { en: "Playful", bn: "চনমনে" },
};

export const TAG_INFO: Record<string, T> = {
  all: { en: "All", bn: "সব" },
  "3d": { en: "3D", bn: "থ্রিডি" },
  modern: { en: "Modern", bn: "আধুনিক" },
  minimal: { en: "Minimal", bn: "মিনিমাল" },
  bold: { en: "Bold", bn: "বোল্ড" },
  luxury: { en: "Luxury", bn: "অভিজাত" },
  playful: { en: "Playful", bn: "প্রাণবন্ত" },
  tech: { en: "Tech", bn: "প্রযুক্তি" },
  cultural: { en: "Cultural", bn: "সাংস্কৃতিক" },
  editorial: { en: "Editorial", bn: "সম্পাদকীয়" },
  neon: { en: "Neon", bn: "নিয়ন" },
};
