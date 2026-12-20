import { FONTS } from "./fonts";
import { MODERN_THEMES } from "./modern";
import { SOLID_THEMES } from "./solid";
import { ThemeConfigSchema, type ThemeConfig, type ThemeInput } from "./types";

const NO_INSET = { top: 0, right: 0, bottom: 0, left: 0 };

const RAW: ThemeInput[] = [
  {
    id: "clean-explainer", no: 1,
    name: { en: "Clean Explainer", bn: "ক্লিন এক্সপ্লেইনার" },
    blurb: { en: "Indigo gradient, frosted icon card, crisp white sans.", bn: "ইন্ডিগো গ্রেডিয়েন্ট, কাচের আইকন কার্ড, ঝকঝকে সাদা লেখা।" },
    tags: ["minimal", "bold"], mode: "dark",
    palette: {
      text: "#ffffff", muted: "#d5d0ff", accent: "#ffd166", accent2: "#8be9ff", hlBg: "#ffd166", hlText: "#2a1a78",
      card: "rgba(255,255,255,0.13)", cardBorder: "rgba(255,255,255,0.34)", cardText: "#ffffff", cardMuted: "#d5d0ff",
      captionBg: "rgba(24,12,84,0.72)", captionText: "#ffffff", captionActive: "#ffd166",
    },
    background: {
      type: "linear", angle: 155, stops: [{ at: 0, color: "#6a4df5" }, { at: 0.55, color: "#4a2fd0" }, { at: 1, color: "#2a1a78" }],
      layers: [
        { kind: "blobs", points: [{ x: 0.12, y: 0.12, r: 0.6, color: "rgba(150,130,255,0.55)" }, { x: 0.95, y: 0.62, r: 0.65, color: "rgba(90,200,255,0.24)" }, { x: 0.2, y: 1, r: 0.55, color: "rgba(255,120,220,0.2)" }] },
        { kind: "dots", color: "#ffffff", opacity: 0.09, size: 54 },
      ],
    },
    type: { display: FONTS.interBlack, body: FONTS.inter, highlight: "pill", effect: "none" },
    chrome: { card: "glass", radius: 36, icon: "glass-tile" },
    motion: { preset: "mask", stagger: 0.055 },
    particles: { kind: "dust", color: "#ffffff", count: 26 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "lightbulb", en: { headline: "Big ideas, made simple", subtitle: "Explain anything in under a minute", highlight: "simple" }, bn: { headline: "কঠিন বিষয়, সহজ ব্যাখ্যা", subtitle: "এক মিনিটেই বুঝিয়ে দিন যেকোনো কিছু", highlight: "সহজ" } },
  },
  {
    id: "classic-gold", no: 2,
    name: { en: "Classic Gold", bn: "ক্লাসিক গোল্ড" },
    blurb: { en: "Charcoal brown, double gold border, serif titles.", bn: "গাঢ় বাদামি পটভূমি, জোড়া সোনালি বর্ডার, সেরিফ শিরোনাম।" },
    tags: ["luxury"], mode: "dark",
    palette: {
      text: "#f8ecd2", muted: "#c9b48a", accent: "#d9b160", accent2: "#f6dfa4", hlBg: "#d9b160", hlText: "#1d150e",
      card: "rgba(217,177,96,0.07)", cardBorder: "#b48a3e", cardText: "#f8ecd2", cardMuted: "#c9b48a",
      captionBg: "rgba(20,13,8,0.8)", captionText: "#f8ecd2", captionActive: "#f0c974",
    },
    background: {
      type: "radial", stops: [{ at: 0, color: "#3a2a1d" }, { at: 0.6, color: "#221810" }, { at: 1, color: "#120c08" }],
      layers: [{ kind: "grain", opacity: 0.09 }, { kind: "light-sweep", color: "#d9b160", opacity: 0.1 }, { kind: "gold-frame", color: "#d9b160", color2: "#f6dfa4" }],
    },
    type: { display: FONTS.playfair, body: FONTS.serifBody, highlight: "color", effect: "gold" },
    chrome: { card: "gold", radius: 4, icon: "ring" },
    motion: { preset: "rise", stagger: 0.08 },
    particles: { kind: "sparkle", color: "#f6dfa4", count: 22 },
    inset: { top: 50, right: 50, bottom: 50, left: 50 },
    sample: { layout: "hero-title", icon: "crown", en: { headline: "Timeless by design", subtitle: "Crafted for stories that last", highlight: "Timeless" }, bn: { headline: "সময়ের ঊর্ধ্বে সৌন্দর্য", subtitle: "যে গল্প বহুদিন মনে থাকে", highlight: "সৌন্দর্য" } },
  },
  {
    id: "blueprint-grid", no: 3,
    name: { en: "Blueprint Grid", bn: "ব্লুপ্রিন্ট গ্রিড" },
    blurb: { en: "Drafting grid, white linework, engineered framing.", bn: "নকশার গ্রিড, সাদা রেখা, প্রকৌশলীর ফ্রেম।" },
    tags: ["tech", "minimal"], mode: "dark",
    palette: {
      text: "#f2f8ff", muted: "#a9cbf0", accent: "#7fd4ff", accent2: "#ffe27a", hlBg: "#ffe27a", hlText: "#0b3a78",
      card: "rgba(8,44,96,0.62)", cardBorder: "#8cc4f5", cardText: "#f2f8ff", cardMuted: "#a9cbf0",
      captionBg: "rgba(5,32,74,0.84)", captionText: "#f2f8ff", captionActive: "#ffe27a",
    },
    background: {
      type: "linear", angle: 165, stops: [{ at: 0, color: "#1257a8" }, { at: 1, color: "#0a3570" }],
      layers: [{ kind: "grid", color: "#bfe0ff", opacity: 0.2, size: 45 }, { kind: "blueprint-frame", color: "#d8ecff" }],
    },
    type: { display: FONTS.mono, body: FONTS.monoBody, highlight: "box", effect: "none", align: "left" },
    chrome: { card: "outline", radius: 0, icon: "square" },
    motion: { preset: "slide", stagger: 0.05 },
    particles: { kind: "none", color: "#ffffff", count: 0 },
    inset: { top: 46, right: 46, bottom: 46, left: 46 },
    sample: { layout: "steps", icon: "ruler", en: { headline: "How it is built", subtitle: "Plan first, then make", highlight: "built" }, bn: { headline: "যেভাবে তৈরি হয়", subtitle: "আগে নকশা, তারপর কাজ", highlight: "তৈরি" } },
  },
  {
    id: "bold-data-stat", no: 4,
    name: { en: "Bold Data Stat", bn: "বোল্ড ডেটা স্ট্যাট" },
    blurb: { en: "Violet to blue, with numbers too big to scroll past.", bn: "বেগুনি থেকে নীল, আর চোখ আটকে যাওয়ার মতো বড় সংখ্যা।" },
    tags: ["bold", "tech"], mode: "dark",
    palette: {
      text: "#ffffff", muted: "#cfd6ff", accent: "#5cf2d6", accent2: "#ffe14d", hlBg: "#5cf2d6", hlText: "#1b0a63",
      card: "rgba(12,6,66,0.46)", cardBorder: "rgba(255,255,255,0.2)", cardText: "#ffffff", cardMuted: "#cfd6ff",
      captionBg: "rgba(14,6,72,0.8)", captionText: "#ffffff", captionActive: "#5cf2d6",
    },
    background: {
      type: "linear", angle: 140, stops: [{ at: 0, color: "#7a1cf0" }, { at: 0.5, color: "#4722e8" }, { at: 1, color: "#0f62f5" }],
      layers: [{ kind: "bars-diagonal", color: "#ffffff", opacity: 0.07 }, { kind: "blobs", points: [{ x: 0.9, y: 0.1, r: 0.5, color: "rgba(92,242,214,0.25)" }] }],
    },
    type: { display: FONTS.interHeavy, body: FONTS.inter, highlight: "color", effect: "none", align: "left" },
    chrome: { card: "solid", radius: 28, icon: "circle" },
    motion: { preset: "slam", stagger: 0.045 },
    particles: { kind: "square", color: "#ffffff", count: 16 },
    inset: NO_INSET,
    sample: { layout: "big-stat", icon: "trending-up", stat: "87%", en: { headline: "of viewers watch on mute", subtitle: "Sample figure for preview", highlight: "mute" }, bn: { headline: "দর্শক শব্দ ছাড়াই দেখেন", subtitle: "প্রিভিউয়ের জন্য নমুনা সংখ্যা", highlight: "শব্দ" } },
  },
  {
    id: "minimal-question", no: 5,
    name: { en: "Minimal Question", bn: "মিনিমাল প্রশ্ন" },
    blurb: { en: "Sage canvas with giant, drifting question marks.", bn: "শান্ত সবুজ ক্যানভাসে ভাসমান বড় প্রশ্নচিহ্ন।" },
    tags: ["minimal"], mode: "light",
    palette: {
      text: "#17403c", muted: "#4a706a", accent: "#e2603c", accent2: "#1f7a70", hlBg: "#17403c", hlText: "#eef7f1",
      card: "rgba(255,255,255,0.66)", cardBorder: "rgba(23,64,60,0.16)", cardText: "#17403c", cardMuted: "#4a706a",
      captionBg: "rgba(23,64,60,0.92)", captionText: "#eef7f1", captionActive: "#ffc27a",
    },
    background: {
      type: "linear", angle: 170, stops: [{ at: 0, color: "#cfe3d6" }, { at: 1, color: "#a5cbc0" }],
      layers: [{ kind: "question-marks", color: "#17403c", opacity: 0.075, count: 6 }],
    },
    type: { display: FONTS.interSemi, body: FONTS.inter, highlight: "color", effect: "none" },
    chrome: { card: "solid", radius: 30, icon: "circle" },
    motion: { preset: "rise", stagger: 0.07 },
    particles: { kind: "none", color: "#ffffff", count: 0 },
    inset: NO_INSET,
    sample: { layout: "question-hook", icon: "circle-help", en: { headline: "What if you started today?", subtitle: "", highlight: "today" }, bn: { headline: "আজই শুরু করলে কেমন হয়?", subtitle: "", highlight: "আজই" } },
  },
  {
    id: "cinematic-constellation", no: 6,
    name: { en: "Cinematic Constellation", bn: "সিনেমাটিক নক্ষত্রমালা" },
    blurb: { en: "Dusk sky, glowing network, travelling pins.", bn: "গোধূলির আকাশ, জ্বলজ্বলে নেটওয়ার্ক ও পিন।" },
    tags: ["tech", "luxury"], mode: "dark",
    palette: {
      text: "#fdf7ff", muted: "#c3b4e6", accent: "#ffb36b", accent2: "#a88bff", hlBg: "#ffb36b", hlText: "#1b1038",
      card: "rgba(40,22,84,0.62)", cardBorder: "rgba(190,160,255,0.4)", cardText: "#fdf7ff", cardMuted: "#c3b4e6",
      captionBg: "rgba(16,9,40,0.78)", captionText: "#fdf7ff", captionActive: "#ffb36b",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#0d0b2a" }, { at: 0.55, color: "#2a1652" }, { at: 1, color: "#5b2a63" }],
      layers: [{ kind: "blobs", points: [{ x: 0.5, y: 1.05, r: 0.8, color: "rgba(255,140,110,0.32)" }, { x: 0.15, y: 0.3, r: 0.5, color: "rgba(110,90,255,0.24)" }] }, { kind: "constellation", color: "#cdb8ff", color2: "#ffb36b", count: 34 }, { kind: "vignette", opacity: 0.5 }],
    },
    type: { display: FONTS.grotesk, body: FONTS.groteskBody, highlight: "glow", effect: "glow" },
    chrome: { card: "glass", radius: 22, icon: "ring" },
    motion: { preset: "rise", stagger: 0.08 },
    particles: { kind: "sparkle", color: "#ffffff", count: 40 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "map-pin", en: { headline: "Every city has a story", subtitle: "Follow the lights", highlight: "story" }, bn: { headline: "প্রতিটি শহরের গল্প আছে", subtitle: "আলোর পথ ধরে চলুন", highlight: "গল্প" } },
  },
  {
    id: "pastel-care", no: 7,
    name: { en: "Pastel Care", bn: "প্যাস্টেল কেয়ার" },
    blurb: { en: "Mint, pink and lavender bubbles with rounded type.", bn: "মিন্ট, গোলাপি ও ল্যাভেন্ডার বুদবুদ, গোলগাল অক্ষর।" },
    tags: ["playful", "minimal"], mode: "light",
    palette: {
      text: "#4a3b6b", muted: "#75678f", accent: "#e8609a", accent2: "#3fae93", hlBg: "#ffc4dc", hlText: "#7a1f4e",
      card: "rgba(255,255,255,0.78)", cardBorder: "rgba(255,255,255,0.95)", cardText: "#4a3b6b", cardMuted: "#75678f",
      captionBg: "rgba(74,59,107,0.92)", captionText: "#ffffff", captionActive: "#ffc4dc",
    },
    background: {
      type: "linear", angle: 145, stops: [{ at: 0, color: "#d3f5e7" }, { at: 0.5, color: "#fbe0ee" }, { at: 1, color: "#ded6fb" }],
      layers: [{ kind: "bubbles", color: "#ffffff", color2: "#ffb8d5", color3: "#b9e9d8", count: 16 }],
    },
    type: { display: FONTS.rounded, body: FONTS.roundedBody, highlight: "pill", effect: "none" },
    chrome: { card: "solid", radius: 54, icon: "circle" },
    motion: { preset: "spring", stagger: 0.06 },
    particles: { kind: "petal", color: "#ff9fc6", count: 12 },
    inset: NO_INSET,
    sample: { layout: "bullet-list", icon: "heart", en: { headline: "Small acts of care", subtitle: "", highlight: "care" }, bn: { headline: "ছোট ছোট যত্ন", subtitle: "", highlight: "যত্ন" } },
  },
  {
    id: "social-thread", no: 8,
    name: { en: "Social Thread", bn: "সোশ্যাল থ্রেড" },
    blurb: { en: "A light post card with avatars and reply bubbles.", bn: "হালকা পোস্ট কার্ড, অ্যাভাটার ও রিপ্লাই বাবল।" },
    tags: ["minimal", "playful"], mode: "light",
    palette: {
      text: "#12181f", muted: "#5b6875", accent: "#1677f0", accent2: "#12a150", hlBg: "#dbeaff", hlText: "#0b57c2",
      card: "#ffffff", cardBorder: "#dbe1e8", cardText: "#12181f", cardMuted: "#5b6875",
      captionBg: "rgba(18,24,31,0.92)", captionText: "#ffffff", captionActive: "#7db8ff",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#eef2f7" }, { at: 1, color: "#dfe7f1" }],
      layers: [{ kind: "feed-lines", color: "#c3cfdd", opacity: 0.5 }],
    },
    type: { display: FONTS.interBlack, body: FONTS.inter, highlight: "marker", effect: "none", align: "left" },
    chrome: { card: "solid", radius: 34, icon: "circle" },
    motion: { preset: "spring", stagger: 0.035 },
    particles: { kind: "none", color: "#1677f0", count: 0 },
    inset: NO_INSET,
    sample: { layout: "chat-bubble", icon: "message-circle", en: { headline: "The reply everyone saved", subtitle: "", highlight: "saved" }, bn: { headline: "যে উত্তরটা সবাই সেভ করেছে", subtitle: "", highlight: "সেভ" } },
  },
  {
    id: "comic-pop", no: 9,
    name: { en: "Comic Pop Art", bn: "কমিক পপ আর্ট" },
    blurb: { en: "Halftone starburst, spiky callouts, tilted punches.", bn: "হাফটোন বিস্ফোরণ, কাঁটাওয়ালা কলআউট, হেলানো লেখা।" },
    tags: ["playful", "bold"], mode: "dark",
    palette: {
      text: "#ffffff", muted: "#fff3b8", accent: "#ffe11a", accent2: "#ff2e3f", hlBg: "#ff2e3f", hlText: "#ffffff",
      card: "#ffffff", cardBorder: "#101418", cardText: "#101418", cardMuted: "#3b444d",
      captionBg: "#ffe11a", captionText: "#101418", captionActive: "#d3121f",
    },
    background: {
      type: "radial", stops: [{ at: 0, color: "#38b9ff" }, { at: 1, color: "#0a6fd8" }],
      layers: [{ kind: "starburst", color: "#6fd0ff", opacity: 0.55, count: 18 }, { kind: "halftone", color: "#0750a8", opacity: 0.5, size: 34 }],
    },
    type: { display: FONTS.comic, body: FONTS.comicBody, highlight: "box", effect: "outline", tilt: -3 },
    chrome: { card: "comic", radius: 10, icon: "burst" },
    motion: { preset: "slam", stagger: 0.07 },
    particles: { kind: "none", color: "#ffffff", count: 0 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "zap", en: { headline: "Wait, it gets better!", subtitle: "Three tricks you missed", highlight: "better" }, bn: { headline: "থামুন! আসল মজা বাকি", subtitle: "তিনটা কৌশল, যা কেউ বলে না", highlight: "মজা" } },
  },
  {
    id: "cyber-terminal", no: 10,
    name: { en: "Cyber Terminal", bn: "সাইবার টার্মিনাল" },
    blurb: { en: "Falling code, emerald borders, typed headlines.", bn: "ঝরে পড়া কোড, পান্না-সবুজ বর্ডার, টাইপ হওয়া শিরোনাম।" },
    tags: ["tech", "neon"], mode: "dark",
    palette: {
      text: "#d6ffe6", muted: "#6fc795", accent: "#29ff8a", accent2: "#c8ff4d", hlBg: "#29ff8a", hlText: "#02140a",
      card: "rgba(3,24,13,0.88)", cardBorder: "#1fbf68", cardText: "#d6ffe6", cardMuted: "#6fc795",
      captionBg: "rgba(1,12,6,0.9)", captionText: "#d6ffe6", captionActive: "#29ff8a",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#020a06" }, { at: 1, color: "#04170d" }],
      layers: [{ kind: "code-rain", color: "#1fbf68", opacity: 0.62, size: 36 }, { kind: "vignette", opacity: 0.45 }, { kind: "scanlines", color: "#000000", opacity: 0.2 }],
    },
    type: { display: FONTS.mono, body: FONTS.monoBody, highlight: "box", effect: "glow", align: "left" },
    chrome: { card: "terminal", radius: 14, icon: "terminal" },
    motion: { preset: "type", stagger: 0.05 },
    particles: { kind: "none", color: "#29ff8a", count: 0 },
    inset: NO_INSET,
    sample: { layout: "bullet-list", icon: "terminal", en: { headline: "Run this first", subtitle: "", highlight: "first" }, bn: { headline: "আগে এটা চালান", subtitle: "", highlight: "আগে" } },
  },
  {
    id: "chalkboard", no: 11,
    name: { en: "Chalkboard Studio", bn: "চকবোর্ড স্টুডিও" },
    blurb: { en: "Slate board, chalk doodles, handwritten yellow.", bn: "স্লেট বোর্ড, চকের আঁকিবুঁকি, হাতে লেখা হলুদ।" },
    tags: ["playful"], mode: "dark",
    palette: {
      text: "#f6f4e8", muted: "#c2d1c4", accent: "#ffe48a", accent2: "#ffadb0", hlBg: "#ffe48a", hlText: "#ffe48a",
      card: "rgba(255,255,255,0.045)", cardBorder: "rgba(246,244,232,0.75)", cardText: "#f6f4e8", cardMuted: "#c2d1c4",
      captionBg: "rgba(18,36,30,0.86)", captionText: "#f6f4e8", captionActive: "#ffe48a",
    },
    background: {
      type: "radial", stops: [{ at: 0, color: "#38584c" }, { at: 1, color: "#22392f" }],
      layers: [{ kind: "chalk-smudge", color: "#ffffff", opacity: 0.06 }, { kind: "doodles", color: "#f6f4e8", opacity: 0.3, count: 10 }],
    },
    type: { display: FONTS.hand, body: FONTS.handBody, highlight: "scribble", effect: "chalk" },
    chrome: { card: "chalk", radius: 26, icon: "doodle" },
    motion: { preset: "write", stagger: 0.12 },
    particles: { kind: "dust", color: "#ffffff", count: 18 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "graduation-cap", en: { headline: "Today's lesson: start small", subtitle: "One step every day", highlight: "start small" }, bn: { headline: "আজকের পাঠ: ছোট করে শুরু", subtitle: "প্রতিদিন এক ধাপ", highlight: "ছোট করে শুরু" } },
  },
  {
    id: "alpona-festive", no: 12,
    name: { en: "Alpona Festive", bn: "আলপনা উৎসব" },
    blurb: { en: "Warm cream with a slowly turning alpona mandala.", bn: "উষ্ণ ক্রিম পটভূমিতে ধীরে ঘোরা আলপনার নকশা।" },
    tags: ["cultural", "playful"], mode: "light",
    palette: {
      text: "#5a1a1f", muted: "#85504a", accent: "#d32f2f", accent2: "#f29a1f", hlBg: "#d32f2f", hlText: "#fff7e6",
      card: "rgba(255,253,246,0.92)", cardBorder: "#eab04e", cardText: "#5a1a1f", cardMuted: "#85504a",
      captionBg: "rgba(90,26,31,0.94)", captionText: "#fff7e6", captionActive: "#ffcf5c",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#fff6e0" }, { at: 1, color: "#fde8c4" }],
      layers: [{ kind: "alpona", color: "#d32f2f", color2: "#f29a1f", color3: "#1f8a5b" }],
    },
    type: { display: FONTS.festive, body: FONTS.serifBody, highlight: "color", effect: "none" },
    chrome: { card: "solid", radius: 30, icon: "circle" },
    motion: { preset: "spring", stagger: 0.07 },
    particles: { kind: "petal", color: "#f29a1f", count: 14 },
    inset: { top: 130, right: 0, bottom: 0, left: 0 },
    sample: { layout: "hero-title", icon: "flower-2", en: { headline: "Shubho Noboborsho!", subtitle: "Colour the new year", highlight: "Noboborsho" }, bn: { headline: "শুভ নববর্ষ!", subtitle: "নতুন বছর হোক রঙিন", highlight: "নববর্ষ" } },
  },
  {
    id: "campus-collage", no: 13,
    name: { en: "Campus Collage", bn: "ক্যাম্পাস কোলাজ" },
    blurb: { en: "Notebook grid, yellow highlighter, cut-out stickers.", bn: "নোটবুকের পাতা, হলুদ হাইলাইটার, কাটা স্টিকার।" },
    tags: ["playful"], mode: "light",
    palette: {
      text: "#22252b", muted: "#565b66", accent: "#f2542d", accent2: "#2d6cdf", hlBg: "#ffe34d", hlText: "#22252b",
      card: "#fffef8", cardBorder: "#22252b", cardText: "#22252b", cardMuted: "#565b66",
      captionBg: "rgba(34,37,43,0.94)", captionText: "#fffef8", captionActive: "#ffe34d",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#fbf5e6" }, { at: 1, color: "#f4ead2" }],
      layers: [{ kind: "notebook", color: "#a9c1dc", color2: "#ef8f8f" }, { kind: "stickers", color: "#f2542d", color2: "#2d6cdf", color3: "#26a269" }],
    },
    type: { display: FONTS.rounded, body: FONTS.roundedBody, highlight: "marker", effect: "none", tilt: -1.5 },
    chrome: { card: "paper", radius: 12, icon: "sticker" },
    motion: { preset: "drop", stagger: 0.06 },
    particles: { kind: "none", color: "#f2542d", count: 0 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "backpack", en: { headline: "Study less, remember more", subtitle: "The night-before survival kit", highlight: "remember more" }, bn: { headline: "কম পড়েও বেশি মনে রাখুন", subtitle: "পরীক্ষার আগের রাতের কৌশল", highlight: "বেশি মনে" } },
  },
  {
    id: "neon-night", no: 14,
    name: { en: "Neon Night", bn: "নিয়ন নাইট" },
    blurb: { en: "Black magenta, cyan and pink tubes that flicker on.", bn: "কালো-ম্যাজেন্টা রাত, জ্বলে ওঠা সায়ান ও গোলাপি নিয়ন।" },
    tags: ["neon", "bold"], mode: "dark",
    palette: {
      text: "#ffffff", muted: "#d9b3e6", accent: "#ff2fa8", accent2: "#22e6ff", hlBg: "#ff2fa8", hlText: "#ff7ccb",
      card: "rgba(28,4,34,0.78)", cardBorder: "#22e6ff", cardText: "#ffffff", cardMuted: "#d9b3e6",
      captionBg: "rgba(14,2,18,0.84)", captionText: "#ffffff", captionActive: "#22e6ff",
    },
    background: {
      type: "radial", stops: [{ at: 0, color: "#3a0a42" }, { at: 0.65, color: "#17041d" }, { at: 1, color: "#09010c" }],
      layers: [{ kind: "neon-frame", color: "#ff2fa8", color2: "#22e6ff" }],
    },
    type: { display: FONTS.grotesk, body: FONTS.groteskBody, highlight: "glow", effect: "glow" },
    chrome: { card: "neon", radius: 28, icon: "ring" },
    motion: { preset: "flicker", stagger: 0.09 },
    particles: { kind: "ember", color: "#ff2fa8", count: 20 },
    inset: { top: 40, right: 40, bottom: 40, left: 40 },
    sample: { layout: "hero-title", icon: "music", en: { headline: "Tonight we go live", subtitle: "Doors open at nine", highlight: "live" }, bn: { headline: "আজ রাতে আমরা লাইভ", subtitle: "শুরু রাত নয়টায়", highlight: "লাইভ" } },
  },
  {
    id: "editorial-newspaper", no: 15,
    name: { en: "Editorial Newspaper", bn: "সম্পাদকীয় সংবাদপত্র" },
    blurb: { en: "Newsprint, serif masthead, framed front page.", bn: "খবরের কাগজ, সেরিফ নামফলক, ফ্রেমে বাঁধা প্রথম পাতা।" },
    tags: ["editorial"], mode: "light",
    palette: {
      text: "#1a1815", muted: "#55504a", accent: "#a3201d", accent2: "#1a1815", hlBg: "#1a1815", hlText: "#f5f0e4",
      card: "rgba(255,252,243,0.7)", cardBorder: "#1a1815", cardText: "#1a1815", cardMuted: "#55504a",
      captionBg: "rgba(26,24,21,0.94)", captionText: "#f5f0e4", captionActive: "#ffb3a6",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#f5f0e4" }, { at: 1, color: "#ebe3d1" }],
      layers: [{ kind: "newsprint", color: "#6b6152", opacity: 0.16 }, { kind: "masthead", color: "#1a1815" }],
    },
    type: { display: FONTS.playfairBlack, body: FONTS.serifBody, highlight: "underline", effect: "none", align: "left" },
    chrome: { card: "flat", radius: 0, icon: "plain" },
    motion: { preset: "mask", stagger: 0.05 },
    particles: { kind: "none", color: "#000000", count: 0 },
    inset: { top: 150, right: 10, bottom: 20, left: 10 },
    sample: { layout: "quote", icon: "newspaper", en: { headline: "Read past the headline", subtitle: "A note from the editor", highlight: "headline" }, bn: { headline: "শিরোনামের পরেও পড়ুন", subtitle: "সম্পাদকের কথা", highlight: "শিরোনামের" } },
  },
  {
    id: "serene-geometric", no: 16,
    name: { en: "Serene Geometric", bn: "শান্ত জ্যামিতি" },
    blurb: { en: "Pointed arch, star lattice, crescent glow in gold.", bn: "খিলান, তারার জালি, সোনালি চাঁদের আভা।" },
    tags: ["cultural", "luxury"], mode: "dark",
    palette: {
      text: "#f5f1e2", muted: "#b3d1c7", accent: "#e3c078", accent2: "#8fd0bd", hlBg: "#e3c078", hlText: "#0f3b38",
      card: "rgba(8,46,44,0.72)", cardBorder: "rgba(227,192,120,0.62)", cardText: "#f5f1e2", cardMuted: "#b3d1c7",
      captionBg: "rgba(6,36,34,0.86)", captionText: "#f5f1e2", captionActive: "#e3c078",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#14524e" }, { at: 1, color: "#0b3431" }],
      layers: [{ kind: "lattice", color: "#e3c078", opacity: 0.17, size: 120 }, { kind: "arch", color: "#e3c078", color2: "#10443f" }, { kind: "crescent", color: "#f4dfae" }],
    },
    type: { display: FONTS.playfair, body: FONTS.serifBody, highlight: "color", effect: "none" },
    chrome: { card: "gold", radius: 18, icon: "ring" },
    motion: { preset: "rise", stagger: 0.09 },
    particles: { kind: "sparkle", color: "#f4dfae", count: 18 },
    inset: { top: 150, right: 70, bottom: 0, left: 70 },
    sample: { layout: "quote", icon: "moon-star", en: { headline: "Patience is a quiet kind of light", subtitle: "Evening reflection", highlight: "light" }, bn: { headline: "ধৈর্য এক নীরব আলো", subtitle: "সন্ধ্যার ভাবনা", highlight: "আলো" } },
  },
  {
    id: "warm-storybook", no: 17,
    name: { en: "Warm Storybook", bn: "গল্পের বই" },
    blurb: { en: "Peach sunlight, an open book and a tiny rocket.", bn: "পিচরঙা রোদ, খোলা বই আর ছোট্ট রকেট।" },
    tags: ["playful"], mode: "light",
    palette: {
      text: "#5b2f1c", muted: "#8a5a43", accent: "#e2622f", accent2: "#2f8f8a", hlBg: "#ffd27a", hlText: "#5b2f1c",
      card: "rgba(255,251,243,0.88)", cardBorder: "rgba(226,98,47,0.3)", cardText: "#5b2f1c", cardMuted: "#8a5a43",
      captionBg: "rgba(91,47,28,0.94)", captionText: "#fff7ea", captionActive: "#ffd27a",
    },
    background: {
      type: "linear", angle: 175, stops: [{ at: 0, color: "#fff0d6" }, { at: 0.6, color: "#ffd9b8" }, { at: 1, color: "#fbb98f" }],
      layers: [{ kind: "sun-glow", color: "#fff6dc", opacity: 0.9 }, { kind: "storybook", color: "#e2622f", color2: "#2f8f8a", color3: "#fffaf0" }],
    },
    type: { display: FONTS.rounded, body: FONTS.roundedBody, highlight: "marker", effect: "none" },
    chrome: { card: "solid", radius: 40, icon: "sticker" },
    motion: { preset: "spring", stagger: 0.06 },
    particles: { kind: "dust", color: "#ffffff", count: 24 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "book-open", en: { headline: "Once upon a tiny idea", subtitle: "A bedtime story for makers", highlight: "tiny idea" }, bn: { headline: "এক যে ছিল ছোট্ট ভাবনা", subtitle: "স্বপ্নবাজদের ঘুমপাড়ানি গল্প", highlight: "ছোট্ট ভাবনা" } },
  },
  {
    id: "retro-pixel", no: 18,
    name: { en: "Retro Pixel Game", bn: "রেট্রো পিক্সেল গেম" },
    blurb: { en: "Indigo night, pixel skyline, arcade yellow.", bn: "ইন্ডিগো রাত, পিক্সেলের শহর, আর্কেড হলুদ।" },
    tags: ["playful", "tech"], mode: "dark",
    palette: {
      text: "#ffdf3d", muted: "#b9bdf7", accent: "#ff5d8f", accent2: "#4de3ff", hlBg: "#ff5d8f", hlText: "#ffffff",
      card: "#1f1a5c", cardBorder: "#ffffff", cardText: "#ffffff", cardMuted: "#b9bdf7",
      captionBg: "#0d0a33", captionText: "#ffffff", captionActive: "#ffdf3d",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#120d45" }, { at: 0.6, color: "#2d1f86" }, { at: 1, color: "#5a2fa8" }],
      layers: [{ kind: "pixel-sky", color: "#ffffff", color2: "#ffdf3d", count: 60 }, { kind: "pixel-city", color: "#0d0a33", color2: "#1c1560", color3: "#ffdf3d" }],
    },
    type: { display: FONTS.pixel, body: FONTS.roundedBody, highlight: "color", effect: "pixel-shadow" },
    chrome: { card: "pixel", radius: 0, icon: "pixel" },
    motion: { preset: "step", stagger: 0.08 },
    particles: { kind: "square", color: "#4de3ff", count: 14 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "gamepad-2", en: { headline: "Level up", subtitle: "Press start to continue", highlight: "up" }, bn: { headline: "পরের লেভেলে চলুন", subtitle: "খেলা শুরু করতে চাপ দিন", highlight: "লেভেলে" } },
  },
  {
    id: "crimson-book-club", no: 19,
    name: { en: "Crimson Book Club", bn: "ক্রিমসন বুক ক্লাব" },
    blurb: { en: "Burgundy velvet, stacked white and yellow titles.", bn: "মেরুন মখমল, সাদা ও হলুদের স্তরে স্তরে শিরোনাম।" },
    tags: ["editorial", "luxury"], mode: "dark",
    palette: {
      text: "#ffffff", muted: "#efc3c4", accent: "#ffd447", accent2: "#ff8a7a", hlBg: "#ffd447", hlText: "#ffd447",
      card: "rgba(48,4,14,0.62)", cardBorder: "rgba(255,212,71,0.42)", cardText: "#ffffff", cardMuted: "#efc3c4",
      captionBg: "rgba(42,3,12,0.86)", captionText: "#ffffff", captionActive: "#ffd447",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#7d1127" }, { at: 1, color: "#3d0614" }],
      layers: [{ kind: "velvet", color: "#c22745", color2: "#1e0208", opacity: 0.5 }, { kind: "vignette", opacity: 0.55 }, { kind: "grain", opacity: 0.07 }],
    },
    type: { display: FONTS.playfairBlack, body: FONTS.inter, highlight: "color", effect: "soft-shadow" },
    chrome: { card: "solid", radius: 12, icon: "circle" },
    motion: { preset: "mask", stagger: 0.07 },
    particles: { kind: "dust", color: "#ffd447", count: 20 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "book-marked", en: { headline: "The book that changed my mind", subtitle: "This month's pick", highlight: "changed my mind" }, bn: { headline: "যে বই আমার ভাবনা বদলে দিয়েছে", subtitle: "এ মাসের নির্বাচিত বই", highlight: "ভাবনা বদলে" } },
  },
  {
    id: "warm-cream-bold", no: 20,
    name: { en: "Warm Cream Bold", bn: "উষ্ণ ক্রিম বোল্ড" },
    blurb: { en: "Quiet cream, charcoal headline, one terracotta word.", bn: "শান্ত ক্রিম, গাঢ় শিরোনাম, একটি পোড়ামাটি রঙের শব্দ।" },
    tags: ["editorial", "minimal"], mode: "light",
    palette: {
      text: "#26221e", muted: "#6f665c", accent: "#c4532d", accent2: "#26221e", hlBg: "#c4532d", hlText: "#c4532d",
      card: "#fffaf0", cardBorder: "#e0d4bf", cardText: "#26221e", cardMuted: "#6f665c",
      captionBg: "rgba(38,34,30,0.94)", captionText: "#fbf3e4", captionActive: "#ffa580",
    },
    background: { type: "linear", angle: 180, stops: [{ at: 0, color: "#f8f0e0" }, { at: 1, color: "#f1e6d1" }], layers: [{ kind: "editorial-rule", color: "#c4532d", color2: "#26221e" }, { kind: "grain", opacity: 0.05 }] },
    type: { display: FONTS.interHeavy, body: FONTS.inter, highlight: "color", effect: "none", align: "left" },
    chrome: { card: "solid", radius: 18, icon: "plain" },
    motion: { preset: "mask", stagger: 0.05 },
    particles: { kind: "none", color: "#c4532d", count: 0 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "pen-line", en: { headline: "Say less. Mean more.", subtitle: "Notes on clear writing", highlight: "Mean more" }, bn: { headline: "কম বলুন, গভীর বলুন", subtitle: "পরিষ্কার লেখার কথা", highlight: "গভীর" } },
  },
  {
    id: "clean-minimal-green", no: 21,
    name: { en: "Clean Minimal Green", bn: "ক্লিন মিনিমাল গ্রিন" },
    blurb: { en: "White canvas, emerald badge, sharp hierarchy.", bn: "সাদা ক্যানভাস, পান্না ব্যাজ, স্পষ্ট বিন্যাস।" },
    tags: ["minimal"], mode: "light",
    palette: {
      text: "#0c1f17", muted: "#50665c", accent: "#0b9f63", accent2: "#0c1f17", hlBg: "#d2f5e3", hlText: "#067a4a",
      card: "#ffffff", cardBorder: "#d3e6dc", cardText: "#0c1f17", cardMuted: "#50665c",
      captionBg: "rgba(12,31,23,0.94)", captionText: "#ffffff", captionActive: "#6cf0b1",
    },
    background: { type: "linear", angle: 180, stops: [{ at: 0, color: "#ffffff" }, { at: 1, color: "#f3faf6" }], layers: [{ kind: "corner-shape", color: "#0b9f63", color2: "#d2f5e3" }] },
    type: { display: FONTS.interBlack, body: FONTS.inter, highlight: "pill", effect: "none", align: "left" },
    chrome: { card: "solid", radius: 22, icon: "square" },
    motion: { preset: "slide", stagger: 0.045 },
    particles: { kind: "none", color: "#0b9f63", count: 0 },
    inset: NO_INSET,
    sample: { layout: "comparison", icon: "leaf", en: { headline: "Before and after", subtitle: "", highlight: "after" }, bn: { headline: "আগে আর পরে", subtitle: "", highlight: "পরে" } },
  },
  {
    id: "synthwave-80s", no: 22,
    name: { en: "Synthwave 80s", bn: "সিন্থওয়েভ ৮০" },
    blurb: { en: "Striped sun, racing grid, chrome titles.", bn: "ডোরাকাটা সূর্য, ছুটন্ত গ্রিড, ক্রোম শিরোনাম।" },
    tags: ["neon", "bold"], mode: "dark",
    palette: {
      text: "#ffffff", muted: "#f3b8ff", accent: "#ff3fa4", accent2: "#36e8ff", hlBg: "#ff3fa4", hlText: "#ffe35c",
      card: "rgba(28,6,64,0.78)", cardBorder: "#ff3fa4", cardText: "#ffffff", cardMuted: "#f3b8ff",
      captionBg: "rgba(20,4,48,0.86)", captionText: "#ffffff", captionActive: "#36e8ff",
    },
    background: {
      type: "linear", angle: 180, stops: [{ at: 0, color: "#120538" }, { at: 0.45, color: "#4a0f77" }, { at: 0.66, color: "#c92a86" }, { at: 0.67, color: "#160430" }, { at: 1, color: "#0b0220" }],
      layers: [{ kind: "synth-sky", color: "#ffffff" }, { kind: "synth-horizon", color: "#ff3fa4", color2: "#36e8ff", color3: "#ffe35c" }],
    },
    type: { display: FONTS.orbitron, body: FONTS.orbitronBody, highlight: "color", effect: "chrome" },
    chrome: { card: "neon", radius: 10, icon: "ring" },
    motion: { preset: "slam", stagger: 0.06 },
    particles: { kind: "none", color: "#ffffff", count: 0 },
    inset: NO_INSET,
    sample: { layout: "hero-title", icon: "sunset", en: { headline: "Back to the future sound", subtitle: "Side A, track one", highlight: "future" }, bn: { headline: "ফিরে চলুন আশির দশকে", subtitle: "ক্যাসেটের প্রথম গান", highlight: "আশির" } },
  },
  {
    id: "glass-search", no: 23,
    name: { en: "Glass Search Hook", bn: "গ্লাস সার্চ হুক" },
    blurb: { en: "Rose and slate blur with a search bar that types.", bn: "গোলাপি-স্লেট আবছা পটভূমি, নিজে টাইপ হওয়া সার্চ বার।" },
    tags: ["minimal", "tech"], mode: "dark",
    palette: {
      text: "#fff6f7", muted: "#e6c8d0", accent: "#ff9db1", accent2: "#a9c7ff", hlBg: "rgba(255,255,255,0.22)", hlText: "#ffffff",
      card: "rgba(255,255,255,0.16)", cardBorder: "rgba(255,255,255,0.42)", cardText: "#ffffff", cardMuted: "#ecd5dc",
      captionBg: "rgba(38,24,38,0.76)", captionText: "#ffffff", captionActive: "#ffb9c7",
    },
    background: {
      type: "linear", angle: 150, stops: [{ at: 0, color: "#7b3f57" }, { at: 0.5, color: "#4a3a56" }, { at: 1, color: "#27364d" }],
      layers: [{ kind: "blobs", speed: 1.6, points: [{ x: 0.2, y: 0.2, r: 0.55, color: "rgba(255,140,160,0.6)" }, { x: 0.85, y: 0.45, r: 0.5, color: "rgba(120,150,220,0.55)" }, { x: 0.35, y: 0.9, r: 0.6, color: "rgba(214,110,140,0.4)" }] }],
    },
    type: { display: FONTS.interSemi, body: FONTS.inter, highlight: "pill", effect: "none" },
    chrome: { card: "glass", radius: 60, icon: "glass-tile" },
    motion: { preset: "rise", stagger: 0.05 },
    particles: { kind: "ring", color: "#ffffff", count: 8 },
    inset: NO_INSET,
    sample: { layout: "search-bar", icon: "search", en: { headline: "Everyone is searching this", subtitle: "how to wake up early", highlight: "searching" }, bn: { headline: "সবাই এটাই খুঁজছে", subtitle: "ভোরে ওঠার সহজ উপায়", highlight: "খুঁজছে" } },
  },
  {
    id: "national-heritage", no: 24,
    name: { en: "National Heritage", bn: "জাতীয় ঐতিহ্য (বিজয়)" },
    blurb: { en: "Forest green, crimson sun, monument geometry.", bn: "গাঢ় সবুজ, লাল সূর্য, স্মৃতিসৌধের জ্যামিতি।" },
    tags: ["cultural", "bold"], mode: "dark",
    palette: {
      text: "#ffffff", muted: "#c0e0cd", accent: "#ffd766", accent2: "#f42a41", hlBg: "#e3162f", hlText: "#ffffff",
      card: "rgba(0,44,28,0.82)", cardBorder: "rgba(255,255,255,0.26)", cardText: "#ffffff", cardMuted: "#c0e0cd",
      captionBg: "rgba(0,34,22,0.88)", captionText: "#ffffff", captionActive: "#ffd766",
    },
    background: { type: "linear", angle: 180, stops: [{ at: 0, color: "#00573f" }, { at: 1, color: "#003324" }], layers: [{ kind: "heritage", color: "#e3162f", color2: "#ffffff", color3: "#ffd766" }] },
    type: { display: FONTS.grotesk, body: FONTS.groteskBody, highlight: "pill", effect: "none" },
    chrome: { card: "solid", radius: 14, icon: "circle" },
    motion: { preset: "rise", stagger: 0.07 },
    particles: { kind: "petal", color: "#e3162f", count: 12 },
    inset: { top: 40, right: 0, bottom: 30, left: 0 },
    sample: { layout: "hero-title", icon: "flag", en: { headline: "A nation that stood up", subtitle: "16 December 1971", highlight: "stood up" }, bn: { headline: "বিজয়ের গৌরবময় দিন", subtitle: "১৬ ডিসেম্বর ১৯৭১", highlight: "গৌরবময়" } },
  },
];

/** Camera and favourite cut for the first 24 themes. The modern ones carry their own. */
const MOVES: Record<string, Pick<ThemeInput["motion"], "camera" | "cut">> = {
  "clean-explainer": { camera: "float", cut: "push" },
  "classic-gold": { camera: "push", cut: "fade" },
  "blueprint-grid": { camera: "drift", cut: "split" },
  "bold-data-stat": { camera: "push", cut: "whip" },
  "minimal-question": { camera: "float", cut: "slide-up" },
  "cinematic-constellation": { camera: "push", cut: "iris" },
  "pastel-care": { camera: "float", cut: "liquid" },
  "social-thread": { camera: "drift", cut: "push" },
  "comic-pop": { camera: "sway", cut: "zoom-pop" },
  "cyber-terminal": { camera: "drift", cut: "glitch" },
  chalkboard: { camera: "sway", cut: "wipe" },
  "alpona-festive": { camera: "float", cut: "iris" },
  "campus-collage": { camera: "sway", cut: "slide-left" },
  "neon-night": { camera: "push", cut: "glitch" },
  "editorial-newspaper": { camera: "drift", cut: "split" },
  "serene-geometric": { camera: "push", cut: "iris" },
  "warm-storybook": { camera: "sway", cut: "liquid" },
  "retro-pixel": { camera: "drift", cut: "tiles" },
  "crimson-book-club": { camera: "push", cut: "fade" },
  "warm-cream-bold": { camera: "drift", cut: "push" },
  "clean-minimal-green": { camera: "float", cut: "slide-up" },
  "synthwave-80s": { camera: "push", cut: "glitch" },
  "glass-search": { camera: "float", cut: "split" },
  "national-heritage": { camera: "push", cut: "wipe" },
};

export const THEMES: ThemeConfig[] = [...RAW, ...MODERN_THEMES, ...SOLID_THEMES].map((t) => ThemeConfigSchema.parse({ ...t, motion: { ...MOVES[t.id], ...t.motion } }));
/** Newest looks first, the way galleries and pickers show them. */
const age = (t: ThemeConfig) => (t.tags.includes("3d") ? 0 : t.tags.includes("modern") ? 1 : 2);
export const GALLERY: ThemeConfig[] = [...THEMES].sort((a, b) => age(a) - age(b) || a.no - b.no);
export const is3D = (t: ThemeConfig) => !!t.type.solid;
const BY_ID = new Map(THEMES.map((t) => [t.id, t]));

export const DEFAULT_THEME_ID = THEMES[0].id;
export const getTheme = (id: string): ThemeConfig => BY_ID.get(id) ?? THEMES[0];

const looks = new WeakMap<ThemeConfig, ThemeConfig[]>();
/** The theme as scene `index` wears it. A theme with a single colourway comes back unchanged. */
export function lookFor(theme: ThemeConfig, index: number): ThemeConfig {
  if (!theme.looks.length) return theme;
  let all = looks.get(theme);
  if (!all) {
    all = [
      theme,
      ...theme.looks.map((l, i): ThemeConfig => ({
        ...theme,
        look: i + 1,
        mode: l.mode ?? theme.mode,
        palette: { ...theme.palette, ...l.palette },
        background: {
          ...theme.background,
          stops: l.stops ?? theme.background.stops,
          layers: theme.background.layers.map((x, n) => ({ ...x, ...l.layers?.[n] })),
        },
      })),
    ];
    looks.set(theme, all);
  }
  return all[index % all.length];
}

const branded = new Map<string, ThemeConfig>();
/** Swaps the accent for a brand colour. Highlight text flips between dark and light to stay readable. */
export function withAccent(theme: ThemeConfig, accent: string | null): ThemeConfig {
  if (!accent || !/^#[0-9a-f]{6}$/i.test(accent)) return theme;
  const key = `${theme.id}|${accent}`;
  const known = branded.get(key);
  if (known) return known;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(accent.slice(i, i + 2), 16));
  const dark = 0.299 * r + 0.587 * g + 0.114 * b < 150;
  const onFill = theme.type.highlight === "pill" || theme.type.highlight === "box" || theme.type.highlight === "marker" || theme.type.highlight === "tape";
  const paint = { accent, hlBg: accent, hlText: onFill ? (dark ? "#ffffff" : "#101010") : accent };
  const out: ThemeConfig = {
    ...theme,
    palette: { ...theme.palette, ...paint },
    looks: theme.looks.map((l) => ({ ...l, palette: { ...l.palette, ...paint } })),
  };
  if (branded.size > 60) branded.clear();
  branded.set(key, out);
  return out;
}
