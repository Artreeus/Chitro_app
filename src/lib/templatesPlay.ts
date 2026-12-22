import type { Template } from "./templates";

/** Starter videos in 3D, and starter videos people can play instead of only watch. */
export const PLAY_TEMPLATES: Template[] = [
  {
    id: "space-quiz", kind: "learning", themeId: "little-planet", music: "playful", captions: "pill", energy: "lively", cover: 1,
    blurb: { en: "Three questions about space. The video waits, keeps score and shows it at the end.", bn: "মহাকাশ নিয়ে তিনটি প্রশ্ন। ভিডিও উত্তরের অপেক্ষা করে, শেষে স্কোর দেখায়।" },
    en: {
      name: "Space quiz",
      script: `How well do you know space? Three questions. Let's go. Question one. Which planet is closest to the Sun? Earth, Mercury or Mars? It is Mercury. Question two. Which planet is the hottest? Venus, Mercury or Jupiter? It is Venus, because its thick air traps the heat. Question three. How long does sunlight take to reach us? Eight seconds, eight minutes or eight hours? About eight minutes. That is the end. Share this with a friend and compare your scores.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "How well do you know space?", subtitle: "Three questions", highlight: "space", icon: "rocket" },
        { at: "Question one", layout: "quiz", headline: "Which planet is closest to the Sun?", highlight: "closest", items: ["Earth", "Mercury", "Mars"], answer: 1, icon: "sun", transition: "slide-up" },
        { at: "Question two", layout: "quiz", headline: "Which planet is the hottest?", highlight: "hottest", items: ["Venus", "Mercury", "Jupiter"], answer: 0, icon: "flame", transition: "push" },
        { at: "Question three", layout: "quiz", headline: "How long does sunlight take to reach us?", highlight: "sunlight", items: ["Eight seconds", "Eight minutes", "Eight hours"], answer: 1, icon: "clock", transition: "slide-up" },
        { at: "That is", layout: "hero-title", headline: "You got {score} of {total}", subtitle: "Can your friends beat that?", highlight: "{score}", icon: "trophy", transition: "zoom-pop" },
        { at: "Share this", layout: "cta", headline: "Share it and compare scores", highlight: "compare", button: "Share the quiz", icon: "share-2", transition: "push" },
      ],
    },
    bn: {
      name: "মহাকাশ কুইজ",
      script: `মহাকাশ সম্পর্কে কতটা জানেন? তিনটি প্রশ্ন। চলুন শুরু করি। প্রথম প্রশ্ন। সূর্যের সবচেয়ে কাছের গ্রহ কোনটি? পৃথিবী, বুধ নাকি মঙ্গল? উত্তর হলো বুধ। দ্বিতীয় প্রশ্ন। সবচেয়ে গরম গ্রহ কোনটি? শুক্র, বুধ নাকি বৃহস্পতি? উত্তর শুক্র, কারণ এর ঘন বাতাস তাপ আটকে রাখে। তৃতীয় প্রশ্ন। সূর্যের আলো আমাদের কাছে আসতে কত সময় লাগে? আট সেকেন্ড, আট মিনিট নাকি আট ঘণ্টা? প্রায় আট মিনিট। এই ছিল কুইজ। বন্ধুকে পাঠিয়ে স্কোর মিলিয়ে দেখুন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "মহাকাশ কতটা চেনেন?", subtitle: "তিনটি প্রশ্ন", highlight: "মহাকাশ", icon: "rocket" },
        { at: "প্রথম প্রশ্ন", layout: "quiz", headline: "সূর্যের সবচেয়ে কাছের গ্রহ কোনটি?", highlight: "সবচেয়ে কাছের", items: ["পৃথিবী", "বুধ", "মঙ্গল"], answer: 1, icon: "sun", transition: "slide-up" },
        { at: "দ্বিতীয় প্রশ্ন", layout: "quiz", headline: "সবচেয়ে গরম গ্রহ কোনটি?", highlight: "গরম গ্রহ", items: ["শুক্র", "বুধ", "বৃহস্পতি"], answer: 0, icon: "flame", transition: "push" },
        { at: "তৃতীয় প্রশ্ন", layout: "quiz", headline: "সূর্যের আলো আসতে কত সময় লাগে?", highlight: "কত সময়", items: ["আট সেকেন্ড", "আট মিনিট", "আট ঘণ্টা"], answer: 1, icon: "clock", transition: "slide-up" },
        { at: "এই ছিল", layout: "hero-title", headline: "{total}টির মধ্যে {score}টি ঠিক", subtitle: "বন্ধুরা কি পারবে?", highlight: "{score}টি", icon: "trophy", transition: "zoom-pop" },
        { at: "বন্ধুকে পাঠিয়ে", layout: "cta", headline: "বন্ধুকে পাঠান, স্কোর মেলান", highlight: "স্কোর", button: "কুইজ শেয়ার করুন", icon: "share-2", transition: "push" },
      ],
    },
  },
  {
    id: "story-path", kind: "story", themeId: "toy-studio", music: "calm", captions: "classic", energy: "lively", cover: 1,
    blurb: { en: "A little story with two roads. The viewer decides which one to take.", bn: "দুই পথের ছোট্ট গল্প। কোন পথে যাবে, ঠিক করবে দর্শক।" },
    en: {
      name: "The lost kite",
      script: `Mina's red kite flew away with the wind. Where should she look first? By the river, or up the hill? She ran down to the river. A boatman had seen something red, floating past the old bridge. She climbed the hill. From the top she could see every tree, and one of them had a red leaf. There it was, caught on a branch, still dancing. Mina laughed, and let the wind take it up again.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Mina's kite flew away", subtitle: "A story with two roads", highlight: "flew away", icon: "wind" },
        { at: "Where should", layout: "choice", headline: "Where should she look first?", highlight: "look first", items: ["By the river", "Up the hill"], itemIcons: ["waves", "mountain"], goto: ["#3", "#4"], icon: "map", transition: "slide-up" },
        { at: "She ran", layout: "chat-bubble", headline: "Down by the river", highlight: "river", messages: [{ from: "me", text: "Did you see a red kite?" }, { from: "them", text: "It floated past the old bridge!" }], icon: "waves", next: "#5", transition: "slide-left" },
        { at: "She climbed", layout: "hero-title", headline: "One tree had a red leaf", subtitle: "She could see it from the hill", highlight: "red leaf", icon: "mountain", transition: "slide-up" },
        { at: "There it", layout: "hero-title", headline: "There it was, still dancing", highlight: "still dancing", icon: "tree-deciduous", transition: "iris" },
        { at: "Mina laughed", layout: "quote", headline: "Fly again, little kite!", highlight: "Fly again", attribution: "Mina", icon: "heart", transition: "zoom-pop" },
      ],
    },
    bn: {
      name: "হারানো ঘুড়ি",
      script: `মিনার লাল ঘুড়িটা বাতাসে উড়ে চলে গেল। সে আগে কোথায় খুঁজবে? নদীর ধারে, নাকি পাহাড়ের ওপরে? সে দৌড়ে গেল নদীর ধারে। মাঝি দেখেছে, লাল কী যেন ভেসে গেছে পুরোনো সেতুর দিকে। সে উঠে গেল পাহাড়ে। ওপর থেকে সব গাছ দেখা যায়, আর একটি গাছে ছিল একটা লাল পাতা। ওই তো ঘুড়িটা, ডালে আটকে এখনো নাচছে। মিনা হেসে উঠল, আর ঘুড়িটা আবার উড়িয়ে দিল বাতাসে।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "মিনার ঘুড়ি উড়ে গেল", subtitle: "দুই পথের এক গল্প", highlight: "উড়ে গেল", icon: "wind" },
        { at: "সে আগে", layout: "choice", headline: "সে আগে কোথায় খুঁজবে?", highlight: "কোথায়", items: ["নদীর ধারে", "পাহাড়ের ওপরে"], itemIcons: ["waves", "mountain"], goto: ["#3", "#4"], icon: "map", transition: "slide-up" },
        { at: "সে দৌড়ে", layout: "chat-bubble", headline: "নদীর ধারে", highlight: "নদীর", messages: [{ from: "me", text: "একটা লাল ঘুড়ি দেখেছেন?" }, { from: "them", text: "পুরোনো সেতুর দিকে ভেসে গেছে!" }], icon: "waves", next: "#5", transition: "slide-left" },
        { at: "সে উঠে", layout: "hero-title", headline: "একটি গাছে লাল পাতা", subtitle: "পাহাড় থেকে দেখা গেল", highlight: "লাল পাতা", icon: "mountain", transition: "slide-up" },
        { at: "ওই তো", layout: "hero-title", headline: "ওই তো, এখনো নাচছে", highlight: "এখনো নাচছে", icon: "tree-deciduous", transition: "iris" },
        { at: "মিনা হেসে", layout: "quote", headline: "আবার ওড়ো, ছোট্ট ঘুড়ি!", highlight: "আবার ওড়ো", attribution: "মিনা", icon: "heart", transition: "zoom-pop" },
      ],
    },
  },
  {
    id: "flash-cards", kind: "learning", themeId: "paper-cutout", music: "lofi", captions: "boxed", energy: "calm", cover: 1,
    blurb: { en: "Tap a card to turn it over. For words, dates, formulas or anything to remember.", bn: "কার্ডে চাপলে উল্টে যায়। শব্দ, সাল, সূত্র বা মনে রাখার যেকোনো কিছুর জন্য।" },
    en: {
      name: "Flash cards",
      script: `Learn three Bangla words in twenty seconds. Read the front, say your guess, then turn the card. Water is pani. Friend is bondhu. Thank you is dhonnobad. Now test yourself. How do you say friend? Pani, bondhu or dhonnobad? It is bondhu. Come back tomorrow for three more.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Three Bangla words in twenty seconds", highlight: "Bangla words", icon: "languages" },
        { at: "Read the", layout: "flip-cards", headline: "Guess, then turn the card", highlight: "turn", items: ["Water", "Friend", "Thank you"], details: ["Pani (পানি)", "Bondhu (বন্ধু)", "Dhonnobad (ধন্যবাদ)"], itemIcons: ["droplets", "users", "hand-heart"], icon: "layers", transition: "push" },
        { at: "Now test", layout: "quiz", headline: "How do you say friend?", highlight: "friend", items: ["Pani", "Bondhu", "Dhonnobad"], answer: 1, icon: "circle-question-mark", transition: "slide-left" },
        { at: "Come back", layout: "cta", headline: "Three more words tomorrow", highlight: "tomorrow", button: "Follow the series", icon: "calendar-heart", transition: "push" },
      ],
    },
    bn: {
      name: "ফ্ল্যাশ কার্ড",
      script: `বিশ সেকেন্ডে শিখুন তিনটি স্প্যানিশ শব্দ। সামনের লেখা পড়ুন, আন্দাজ করুন, তারপর কার্ড উল্টান। পানি মানে আগুয়া। বন্ধু মানে আমিগো। ধন্যবাদ মানে গ্রাসিয়াস। এবার নিজেকে যাচাই করুন। বন্ধু বলবেন কীভাবে? আগুয়া, আমিগো নাকি গ্রাসিয়াস? উত্তর হলো আমিগো। কাল আসুন, আরও তিনটি শিখব।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "বিশ সেকেন্ডে তিনটি স্প্যানিশ শব্দ", highlight: "স্প্যানিশ শব্দ", icon: "languages" },
        { at: "সামনের লেখা", layout: "flip-cards", headline: "আন্দাজ করুন, কার্ড উল্টান", highlight: "উল্টান", items: ["পানি", "বন্ধু", "ধন্যবাদ"], details: ["আগুয়া (agua)", "আমিগো (amigo)", "গ্রাসিয়াস (gracias)"], itemIcons: ["droplets", "users", "hand-heart"], icon: "layers", transition: "push" },
        { at: "এবার নিজেকে", layout: "quiz", headline: "বন্ধু বলবেন কীভাবে?", highlight: "বন্ধু", items: ["আগুয়া", "আমিগো", "গ্রাসিয়াস"], answer: 1, icon: "circle-question-mark", transition: "slide-left" },
        { at: "কাল আসুন", layout: "cta", headline: "কাল আরও তিনটি শব্দ", highlight: "কাল", button: "সিরিজটি ফলো করুন", icon: "calendar-heart", transition: "push" },
      ],
    },
  },
  {
    id: "plan-finder", kind: "business", themeId: "block-city", music: "focus", captions: "pill", energy: "lively", cover: 0,
    blurb: { en: "Ask one question, then show each viewer the offer that fits. Add your link to the button.", bn: "একটি প্রশ্ন করুন, তারপর যার যেটা দরকার সেই অফার দেখান। বোতামে নিজের লিংক দিন।" },
    en: {
      name: "Plan finder",
      script: `Which plan is right for you? Just starting out, or already growing? Starting out? Take the small plan. One project, all the basics, and help by email. Already growing? Take the big plan. Unlimited projects, your whole team, and help by phone. Not sure yet? Talk to us. We will find it together.`,
      scenes: [
        { at: "", layout: "choice", headline: "Which plan is right for you?", highlight: "for you", items: ["Just starting out", "Already growing"], itemIcons: ["sprout", "rocket"], goto: ["#2", "#3"], icon: "signpost" },
        { at: "Starting out", layout: "price-card", headline: "Small plan", highlight: "Small", stat: { value: "$9", label: "per month" }, items: ["One project", "All the basics", "Help by email"], button: "Start small", icon: "sprout", next: "end", transition: "slide-left" },
        { at: "Already growing?", layout: "price-card", headline: "Big plan", highlight: "Big", stat: { value: "$29", label: "per month" }, attribution: "$39", items: ["Unlimited projects", "Your whole team", "Help by phone"], button: "Go big", icon: "rocket", next: "end", transition: "push" },
        { at: "Not sure", layout: "cta", headline: "Not sure yet? Talk to us", highlight: "Talk to us", button: "Send a message", icon: "messages-square", transition: "slide-up" },
      ],
    },
    bn: {
      name: "প্ল্যান বাছাই",
      script: `কোন প্ল্যান আপনার জন্য ঠিক? সবে শুরু করছেন, নাকি ব্যবসা বাড়ছে? সবে শুরু? নিন ছোট প্ল্যান। একটি প্রজেক্ট, দরকারি সবকিছু, আর ইমেইলে সাহায্য। ব্যবসা বাড়ছে? নিন বড় প্ল্যান। যত খুশি প্রজেক্ট, পুরো দল, আর ফোনে সাহায্য। এখনো নিশ্চিত নন? কথা বলুন আমাদের সঙ্গে। একসঙ্গে খুঁজে নেব।`,
      scenes: [
        { at: "", layout: "choice", headline: "কোন প্ল্যান আপনার জন্য?", highlight: "আপনার জন্য", items: ["সবে শুরু করছি", "ব্যবসা বাড়ছে"], itemIcons: ["sprout", "rocket"], goto: ["#2", "#3"], icon: "signpost" },
        { at: "সবে শুরু?", layout: "price-card", headline: "ছোট প্ল্যান", highlight: "ছোট", stat: { value: "৳৯০০", label: "প্রতি মাসে" }, items: ["একটি প্রজেক্ট", "দরকারি সবকিছু", "ইমেইলে সাহায্য"], button: "ছোট করে শুরু", icon: "sprout", next: "end", transition: "slide-left" },
        { at: "ব্যবসা বাড়ছে? নিন", layout: "price-card", headline: "বড় প্ল্যান", highlight: "বড়", stat: { value: "৳২৯০০", label: "প্রতি মাসে" }, attribution: "৳৩৯০০", items: ["যত খুশি প্রজেক্ট", "পুরো দল", "ফোনে সাহায্য"], button: "বড় প্ল্যান নিন", icon: "rocket", next: "end", transition: "push" },
        { at: "এখনো নিশ্চিত", layout: "cta", headline: "নিশ্চিত নন? কথা বলুন", highlight: "কথা বলুন", button: "মেসেজ পাঠান", icon: "messages-square", transition: "slide-up" },
      ],
    },
  },
  {
    id: "makeover", kind: "business", themeId: "warm-cream-bold", music: "uplift", captions: "reveal", energy: "lively", cover: 1,
    blurb: { en: "Two pictures and a line to drag between them. For rooms, repairs, design and fitness.", bn: "দুটি ছবি, মাঝে টানার দাগ। ঘর সাজানো, মেরামত, ডিজাইন বা ফিটনেসের জন্য।" },
    en: {
      name: "Before and after",
      script: `One weekend changed this whole room. Here is how it looked before, and here it is after. The walls were dark, and the shelves were full. Now it is bright, open and calm. We did it in three steps. Clear the clutter. Paint the walls. Bring in plants and light. Want this for your room? Send us a photo today.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "One weekend, a whole new room", highlight: "new room", icon: "paint-roller" },
        { at: "Here is", layout: "before-after", headline: "Drag to see the change", highlight: "change", comparison: { leftTitle: "Before", leftItems: ["Dark walls", "Full shelves"], rightTitle: "After", rightItems: ["Bright and open", "Calm"] }, icon: "square-split-horizontal", transition: "push" },
        { at: "We did", layout: "steps", headline: "Done in three steps", highlight: "three steps", items: ["Clear the clutter", "Paint the walls", "Bring in plants and light"], icon: "list-ordered", transition: "slide-up" },
        { at: "Want this", layout: "cta", headline: "Want this for your room?", highlight: "your room", button: "Send a photo", icon: "camera", transition: "push" },
      ],
    },
    bn: {
      name: "আগে ও পরে",
      script: `মাত্র দুই দিনেই বদলে গেছে পুরো ঘর। দেখুন আগে কেমন ছিল, আর পরে কেমন হলো। দেয়াল ছিল অন্ধকার, তাক ছিল ঠাসা। এখন ঘরটা উজ্জ্বল, খোলামেলা আর শান্ত। কাজটা হয়েছে তিন ধাপে। বাড়তি জিনিস সরান। দেয়াল রং করুন। গাছ আর আলো আনুন। আপনার ঘরেও এমন চান? আজই একটা ছবি পাঠান।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "দুই দিনে একদম নতুন ঘর", highlight: "নতুন ঘর", icon: "paint-roller" },
        { at: "দেখুন আগে", layout: "before-after", headline: "দাগ টেনে বদলটা দেখুন", highlight: "বদলটা", comparison: { leftTitle: "আগে", leftItems: ["অন্ধকার দেয়াল", "ঠাসা তাক"], rightTitle: "পরে", rightItems: ["উজ্জ্বল, খোলামেলা", "শান্ত"] }, icon: "square-split-horizontal", transition: "push" },
        { at: "কাজটা হয়েছে", layout: "steps", headline: "মাত্র তিন ধাপে", highlight: "তিন ধাপে", items: ["বাড়তি জিনিস সরান", "দেয়াল রং করুন", "গাছ আর আলো আনুন"], icon: "list-ordered", transition: "slide-up" },
        { at: "আপনার ঘরেও", layout: "cta", headline: "আপনার ঘরেও এমন চান?", highlight: "আপনার ঘরেও", button: "ছবি পাঠান", icon: "camera", transition: "push" },
      ],
    },
  },
  {
    id: "big-drop", kind: "business", themeId: "molten-chrome", music: "epic", captions: "glow", energy: "max", cover: 2,
    blurb: { en: "Three, two, one. A countdown in liquid metal, then the reveal.", bn: "তিন, দুই, এক। তরল ধাতুর কাউন্টডাউন, তারপর চমক।" },
    en: {
      name: "The big drop",
      script: `Something new is coming. We kept it quiet for months. Ready? Three, two, one. Here it is. Lighter, faster and built to last. Order before Friday and delivery is free. Tap the link. The first ones are going fast.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Something new is coming", highlight: "new", icon: "gem" },
        { at: "Ready? Three", layout: "countdown", headline: "Here it is", subtitle: "Ready?", highlight: "Here", stat: { value: "3", label: "" }, icon: "sparkles", transition: "flash" },
        { at: "Lighter, faster", layout: "feature-grid", headline: "Made to be used", highlight: "used", items: ["Lighter", "Faster", "Built to last"], itemIcons: ["feather", "zap", "shield-check"], icon: "star", transition: "liquid" },
        { at: "Order before", layout: "hero-title", headline: "Free delivery until Friday", highlight: "Free delivery", icon: "truck", transition: "whip" },
        { at: "Tap the", layout: "cta", headline: "The first ones go fast", highlight: "first ones", button: "Order yours", icon: "shopping-bag", transition: "liquid" },
      ],
    },
    bn: {
      name: "বড় চমক",
      script: `নতুন কিছু আসছে। মাসের পর মাস আমরা চুপ ছিলাম। প্রস্তুত তো? তিন, দুই, এক। এই যে দেখুন। আরও হালকা, আরও দ্রুত, আর টেকসই। শুক্রবারের আগে অর্ডার করলে ডেলিভারি ফ্রি। লিংকে চাপুন। প্রথম ব্যাচ দ্রুত ফুরিয়ে যাচ্ছে।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "নতুন কিছু আসছে", highlight: "নতুন", icon: "gem" },
        { at: "প্রস্তুত তো?", layout: "countdown", headline: "এই যে দেখুন", subtitle: "প্রস্তুত তো?", highlight: "দেখুন", stat: { value: "৩", label: "" }, icon: "sparkles", transition: "flash" },
        { at: "আরও হালকা", layout: "feature-grid", headline: "কাজের জন্যই তৈরি", highlight: "কাজের", items: ["আরও হালকা", "আরও দ্রুত", "টেকসই"], itemIcons: ["feather", "zap", "shield-check"], icon: "star", transition: "liquid" },
        { at: "শুক্রবারের আগে", layout: "hero-title", headline: "শুক্রবার পর্যন্ত ফ্রি ডেলিভারি", highlight: "ফ্রি ডেলিভারি", icon: "truck", transition: "whip" },
        { at: "লিংকে চাপুন", layout: "cta", headline: "প্রথম ব্যাচ দ্রুত ফুরাচ্ছে", highlight: "প্রথম ব্যাচ", button: "অর্ডার করুন", icon: "shopping-bag", transition: "liquid" },
      ],
    },
  },
  {
    id: "birthday-party", kind: "occasion", themeId: "balloon-party", music: "playful", captions: "pop", energy: "max", cover: 0,
    blurb: { en: "An invitation blown up like a balloon. Change the name, date and place.", bn: "বেলুনের মতো ফোলানো নিমন্ত্রণ। নাম, তারিখ আর জায়গা বদলে নিন।" },
    en: {
      name: "Birthday invitation",
      script: `Tara is turning seven, and you are invited! Come on Saturday at four o'clock, to the garden behind our house. There will be cake, games and a magic show. Wear your brightest colours, and bring your biggest smile. Can you come? Tell us by Thursday. See you at the party!`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Tara is turning seven!", subtitle: "And you are invited", highlight: "seven", icon: "cake" },
        { at: "Come on", layout: "notifications", headline: "Save the date", highlight: "date", items: ["Saturday", "Four o'clock", "The garden behind our house"], itemIcons: ["calendar-heart", "clock", "map-pin"], icon: "calendar-heart", transition: "zoom-pop" },
        { at: "There will", layout: "feature-grid", headline: "What is waiting", highlight: "waiting", items: ["Cake", "Games", "A magic show"], itemIcons: ["cake-slice", "gamepad-2", "wand-sparkles"], icon: "party-popper", transition: "slide-up" },
        { at: "Wear your", layout: "kinetic-text", headline: "Wear your brightest colours", highlight: "brightest biggest", icon: "palette", transition: "liquid" },
        { at: "Can you", layout: "cta", headline: "Can you come?", highlight: "come", button: "Tell us by Thursday", icon: "mail", transition: "zoom-pop" },
      ],
    },
    bn: {
      name: "জন্মদিনের নিমন্ত্রণ",
      script: `তারার সাত বছর হচ্ছে, আর আপনি আমন্ত্রিত! আসুন শনিবার বিকেল চারটায়, আমাদের বাড়ির পেছনের বাগানে। থাকবে কেক, খেলা আর জাদুর আসর। সবচেয়ে উজ্জ্বল জামাটা পরুন, আর আনুন সবচেয়ে বড় হাসি। আসতে পারবেন তো? বৃহস্পতিবারের মধ্যে জানান। দেখা হবে পার্টিতে!`,
      scenes: [
        { at: "", layout: "hero-title", headline: "তারার সাত বছর হচ্ছে!", subtitle: "আর আপনি আমন্ত্রিত", highlight: "সাত বছর", icon: "cake" },
        { at: "আসুন শনিবার", layout: "notifications", headline: "তারিখটা মনে রাখুন", highlight: "তারিখটা", items: ["শনিবার", "বিকেল চারটা", "বাড়ির পেছনের বাগান"], itemIcons: ["calendar-heart", "clock", "map-pin"], icon: "calendar-heart", transition: "zoom-pop" },
        { at: "থাকবে কেক", layout: "feature-grid", headline: "যা যা থাকছে", highlight: "থাকছে", items: ["কেক", "খেলা", "জাদুর আসর"], itemIcons: ["cake-slice", "gamepad-2", "wand-sparkles"], icon: "party-popper", transition: "slide-up" },
        { at: "সবচেয়ে উজ্জ্বল", layout: "kinetic-text", headline: "সবচেয়ে উজ্জ্বল জামাটা পরুন", highlight: "উজ্জ্বল হাসি", icon: "palette", transition: "liquid" },
        { at: "আসতে পারবেন", layout: "cta", headline: "আসতে পারবেন তো?", highlight: "পারবেন", button: "বৃহস্পতিবারের মধ্যে জানান", icon: "mail", transition: "zoom-pop" },
      ],
    },
  },
  {
    id: "speed-of-light", kind: "learning", themeId: "warp-tunnel", music: "focus", captions: "glow", energy: "max", cover: 1,
    blurb: { en: "Ride along with light, from the Moon to the nearest star.", bn: "আলোর সঙ্গে ছুটুন, চাঁদ থেকে সবচেয়ে কাছের তারা পর্যন্ত।" },
    en: {
      name: "How fast is light?",
      script: `Nothing in the universe is faster than light. It covers about 300,000 kilometres every second. At that speed you would circle the Earth more than seven times in one second. The Moon is just over one second away. The Sun is about eight minutes away. The nearest star after the Sun? More than four years. So when you look at the stars, you are looking into the past.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Nothing is faster than light", highlight: "faster", icon: "zap" },
        { at: "It covers", layout: "big-stat", headline: "kilometres every second", highlight: "second", stat: { value: "300,000", label: "" }, icon: "gauge", transition: "flash" },
        { at: "At that", layout: "hero-title", headline: "Seven times around the Earth", subtitle: "In one second", highlight: "Seven times", icon: "globe", transition: "whip" },
        { at: "The Moon", layout: "timeline", headline: "How far is it?", highlight: "far", items: ["1 second: The Moon", "8 minutes: The Sun", "4 years: The nearest star"], icon: "telescope", transition: "flash" },
        { at: "So when", layout: "kinetic-text", headline: "You are looking into the past", highlight: "stars past", icon: "star", transition: "zoom-pop" },
      ],
    },
    bn: {
      name: "আলো কত দ্রুত?",
      script: `মহাবিশ্বে আলোর চেয়ে দ্রুত কিছু নেই। প্রতি সেকেন্ডে আলো যায় প্রায় ৩,০০,০০০ কিলোমিটার। এই গতিতে এক সেকেন্ডে পৃথিবী ঘুরে আসা যায় সাত বারের বেশি। চাঁদ এক সেকেন্ডের একটু বেশি দূরে। সূর্য প্রায় আট মিনিট দূরে। সূর্যের পরে সবচেয়ে কাছের তারা? চার বছরেরও বেশি। তাই তারার দিকে তাকালে, আপনি আসলে অতীত দেখেন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "আলোর চেয়ে দ্রুত কিছু নেই", highlight: "দ্রুত", icon: "zap" },
        { at: "প্রতি সেকেন্ডে", layout: "big-stat", headline: "কিলোমিটার প্রতি সেকেন্ডে", highlight: "সেকেন্ডে", stat: { value: "৩,০০,০০০", label: "" }, icon: "gauge", transition: "flash" },
        { at: "এই গতিতে", layout: "hero-title", headline: "সাতবার পৃথিবী ঘোরা", subtitle: "মাত্র এক সেকেন্ডে", highlight: "সাতবার", icon: "globe", transition: "whip" },
        { at: "চাঁদ এক", layout: "timeline", headline: "কোনটা কত দূরে?", highlight: "কত দূরে", items: ["১ সেকেন্ড: চাঁদ", "৮ মিনিট: সূর্য", "৪ বছর: কাছের তারা"], icon: "telescope", transition: "flash" },
        { at: "তাই তারার", layout: "kinetic-text", headline: "আপনি আসলে অতীত দেখেন", highlight: "তারার অতীত", icon: "star", transition: "zoom-pop" },
      ],
    },
  },
  {
    id: "award-night", kind: "occasion", themeId: "golden-stage", music: "epic", captions: "classic", energy: "lively", cover: 2,
    blurb: { en: "Spotlights, falling gold and a drum roll for your best people.", bn: "স্পটলাইট, সোনার বৃষ্টি আর সেরা মানুষদের জন্য করতালি।" },
    en: {
      name: "And the award goes to",
      script: `Good evening, and welcome to our award night. This prize is for someone who helped everyone, every single day. The votes are in. Three, two, one. Congratulations, Ayesha! You answered every question, stayed calm, and made us laugh. Thank you for a wonderful year. Leave a kind word for Ayesha in the comments.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Welcome to our award night", highlight: "award night", icon: "award" },
        { at: "The votes", layout: "countdown", headline: "Congratulations, Ayesha!", subtitle: "The votes are in", highlight: "Ayesha", stat: { value: "3", label: "" }, icon: "trophy", transition: "iris" },
        { at: "You answered", layout: "bullet-list", headline: "Why we chose you", highlight: "you", items: ["Answered every question", "Stayed calm", "Made us laugh"], icon: "heart", transition: "push" },
        { at: "Thank you", layout: "quote", headline: "Thank you for a wonderful year", highlight: "wonderful year", attribution: "Your team", icon: "hand-heart", transition: "iris" },
        { at: "Leave a", layout: "cta", headline: "Leave a kind word", highlight: "kind word", button: "Write a comment", icon: "message-circle-heart", transition: "slide-up" },
      ],
    },
    bn: {
      name: "পুরস্কার পাচ্ছেন যিনি",
      script: `শুভ সন্ধ্যা, পুরস্কার রাতে আপনাকে স্বাগতম। এই পুরস্কার তাঁর জন্য, যিনি প্রতিদিন সবাইকে সাহায্য করেছেন। ভোট গোনা শেষ। তিন, দুই, এক। অভিনন্দন, আয়েশা! আপনি সব প্রশ্নের উত্তর দিয়েছেন, শান্ত থেকেছেন, আর আমাদের হাসিয়েছেন। দারুণ একটি বছরের জন্য ধন্যবাদ। আয়েশার জন্য কমেন্টে দুটো ভালো কথা লিখুন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "পুরস্কার রাতে স্বাগতম", highlight: "পুরস্কার রাতে", icon: "award" },
        { at: "ভোট গোনা", layout: "countdown", headline: "অভিনন্দন, আয়েশা!", subtitle: "ভোট গোনা শেষ", highlight: "আয়েশা", stat: { value: "৩", label: "" }, icon: "trophy", transition: "iris" },
        { at: "আপনি সব", layout: "bullet-list", headline: "কেন আপনিই সেরা", highlight: "আপনিই", items: ["সব প্রশ্নের উত্তর দিয়েছেন", "শান্ত থেকেছেন", "আমাদের হাসিয়েছেন"], icon: "heart", transition: "push" },
        { at: "দারুণ একটি", layout: "quote", headline: "দারুণ একটি বছরের জন্য ধন্যবাদ", highlight: "দারুণ", attribution: "আপনার দল", icon: "hand-heart", transition: "iris" },
        { at: "আয়েশার জন্য", layout: "cta", headline: "দুটো ভালো কথা লিখুন", highlight: "ভালো কথা", button: "কমেন্ট করুন", icon: "message-circle-heart", transition: "slide-up" },
      ],
    },
  },
  {
    id: "noboborsho", kind: "occasion", themeId: "clay-alpona", music: "uplift", captions: "pill", energy: "lively", cover: 0,
    blurb: { en: "Pohela Boishakh greetings on a blooming clay alpona.", bn: "মাটির আলপনায় পহেলা বৈশাখের শুভেচ্ছা।" },
    en: {
      name: "Pohela Boishakh",
      script: `Shubho Noboborsho! Happy Bangla New Year. Today the streets are full of colour, music and masks. Eat something sweet, wear red and white, and visit someone you love. Let the old year's worries go. May the new year be kind to you and your family. From all of us, Shubho Noboborsho.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Shubho Noboborsho", subtitle: "Happy Bangla New Year", highlight: "Noboborsho", icon: "flower-2" },
        { at: "Today the", layout: "feature-grid", headline: "The streets are full of", highlight: "full", items: ["Colour", "Music", "Masks"], itemIcons: ["palette", "drum", "drama"], icon: "sun", transition: "iris" },
        { at: "Eat something", layout: "bullet-list", headline: "How to celebrate", highlight: "celebrate", items: ["Eat something sweet", "Wear red and white", "Visit someone you love"], icon: "party-popper", transition: "slide-up" },
        { at: "Let the", layout: "kinetic-text", headline: "Let the old worries go", highlight: "worries kind", icon: "wind", transition: "fade" },
        { at: "From all", layout: "hero-title", headline: "From all of us to you", subtitle: "Shubho Noboborsho", highlight: "to you", icon: "heart", transition: "iris" },
      ],
    },
    bn: {
      name: "পহেলা বৈশাখ",
      script: `শুভ নববর্ষ! বাংলা নতুন বছরের শুভেচ্ছা। আজ পথে পথে রং, গান আর মুখোশের মেলা। মিষ্টি কিছু খান, লাল সাদা পরুন, আর প্রিয় কারও বাড়ি যান। পুরোনো বছরের দুশ্চিন্তা ঝেড়ে ফেলুন। নতুন বছর আপনার ও পরিবারের জন্য ভালো কাটুক। আমাদের সবার পক্ষ থেকে, শুভ নববর্ষ।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "শুভ নববর্ষ", subtitle: "বাংলা নতুন বছরের শুভেচ্ছা", highlight: "নববর্ষ", icon: "flower-2" },
        { at: "আজ পথে", layout: "feature-grid", headline: "পথে পথে আজ", highlight: "আজ", items: ["রং", "গান", "মুখোশ"], itemIcons: ["palette", "drum", "drama"], icon: "sun", transition: "iris" },
        { at: "মিষ্টি কিছু", layout: "bullet-list", headline: "যেভাবে কাটাবেন দিনটা", highlight: "দিনটা", items: ["মিষ্টি কিছু খান", "লাল সাদা পরুন", "প্রিয় কারও বাড়ি যান"], icon: "party-popper", transition: "slide-up" },
        { at: "পুরোনো বছরের", layout: "kinetic-text", headline: "দুশ্চিন্তা ঝেড়ে ফেলুন", highlight: "দুশ্চিন্তা ভালো", icon: "wind", transition: "fade" },
        { at: "আমাদের সবার", layout: "hero-title", headline: "আমাদের সবার পক্ষ থেকে", subtitle: "শুভ নববর্ষ", highlight: "সবার", icon: "heart", transition: "iris" },
      ],
    },
  },
  {
    id: "toy-tour", kind: "business", themeId: "toy-studio", music: "lofi", captions: "pill", energy: "lively", cover: 2,
    blurb: { en: "Explain any service in three building blocks, on a clay set.", bn: "যেকোনো সেবা বোঝান তিনটি ব্লকে, মাটির সেটে।" },
    en: {
      name: "How it works",
      script: `How does it work? It is easier than you think. First, tell us what you need. Second, we send you a plan. Third, we build it together. You see every step, and you can change your mind at any time. Most projects take about two weeks. Ready to start? Write to us today.`,
      scenes: [
        { at: "", layout: "question-hook", headline: "How does it work?", highlight: "work", icon: "puzzle" },
        { at: "First, tell", layout: "steps", headline: "Three building blocks", highlight: "Three", items: ["Tell us what you need", "We send you a plan", "We build it together"], icon: "blocks", transition: "push" },
        { at: "You see", layout: "feature-grid", headline: "You stay in control", highlight: "in control", items: ["See every step", "Change your mind"], itemIcons: ["eye", "refresh-cw"], icon: "hand", transition: "slide-up" },
        { at: "Most projects", layout: "big-stat", headline: "weeks for most projects", highlight: "weeks", stat: { value: "2", label: "" }, icon: "calendar-days", transition: "push" },
        { at: "Ready to", layout: "cta", headline: "Ready to start?", highlight: "start", button: "Write to us", icon: "mail", transition: "zoom-pop" },
      ],
    },
    bn: {
      name: "যেভাবে কাজ হয়",
      script: `কাজটা হয় কীভাবে? যা ভাবছেন তার চেয়েও সহজ। প্রথমে বলুন আপনার কী দরকার। এরপর আমরা একটি পরিকল্পনা পাঠাই। তারপর একসঙ্গে গড়ে তুলি। প্রতিটি ধাপ আপনি দেখবেন, আর যখন খুশি মত বদলাতে পারবেন। বেশির ভাগ কাজে লাগে দুই সপ্তাহ। শুরু করতে চান? আজই লিখুন আমাদের।`,
      scenes: [
        { at: "", layout: "question-hook", headline: "কাজটা হয় কীভাবে?", highlight: "কীভাবে", icon: "puzzle" },
        { at: "প্রথমে বলুন", layout: "steps", headline: "মাত্র তিনটি ব্লক", highlight: "তিনটি", items: ["বলুন আপনার কী দরকার", "আমরা পরিকল্পনা পাঠাই", "একসঙ্গে গড়ে তুলি"], icon: "blocks", transition: "push" },
        { at: "প্রতিটি ধাপ", layout: "feature-grid", headline: "সিদ্ধান্ত আপনারই", highlight: "আপনারই", items: ["প্রতিটি ধাপ দেখুন", "মত বদলান"], itemIcons: ["eye", "refresh-cw"], icon: "hand", transition: "slide-up" },
        { at: "বেশির ভাগ", layout: "big-stat", headline: "সপ্তাহে বেশির ভাগ কাজ শেষ", highlight: "সপ্তাহে", stat: { value: "২", label: "" }, icon: "calendar-days", transition: "push" },
        { at: "শুরু করতে", layout: "cta", headline: "শুরু করতে চান?", highlight: "শুরু", button: "আমাদের লিখুন", icon: "mail", transition: "zoom-pop" },
      ],
    },
  },
  {
    id: "earth-facts", kind: "learning", themeId: "little-planet", music: "calm", captions: "reveal", energy: "calm", cover: 1,
    blurb: { en: "Our planet in a few big numbers, with the globe turning below.", bn: "কয়েকটি বড় সংখ্যায় আমাদের পৃথিবী, নিচে ঘুরছে গ্রহটি।" },
    en: {
      name: "Earth in numbers",
      script: `Let's look at our home from far away. About 71 percent of its surface is water. More than eight billion people live on the rest. At the equator, the ground under your feet moves at about 1,670 kilometres per hour. And yet it feels perfectly still. There is only one Earth. Look after it.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Our home from far away", highlight: "home", icon: "earth" },
        { at: "About 71", layout: "progress-ring", headline: "of the surface is water", highlight: "water", stat: { value: "71%", label: "" }, icon: "droplets", transition: "slide-up" },
        { at: "More than", layout: "big-stat", headline: "billion people live here", highlight: "people", stat: { value: "8", label: "" }, icon: "users", transition: "push" },
        { at: "At the", layout: "big-stat", headline: "km per hour at the equator", highlight: "equator", stat: { value: "1,670", label: "" }, icon: "gauge", transition: "slide-up" },
        { at: "There is", layout: "quote", headline: "There is only one Earth", highlight: "only one", icon: "heart", transition: "iris" },
      ],
    },
    bn: {
      name: "সংখ্যায় পৃথিবী",
      script: `চলুন অনেক দূর থেকে আমাদের ঘরটা দেখি। এর উপরিভাগের প্রায় ৭১ শতাংশ পানি। বাকি অংশে থাকে আট শ কোটির বেশি মানুষ। বিষুবরেখায় আপনার পায়ের নিচের মাটি ছুটছে ঘণ্টায় প্রায় ১,৬৭০ কিলোমিটার বেগে। অথচ মনে হয় সব একদম স্থির। পৃথিবী একটাই। এর যত্ন নিন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "দূর থেকে আমাদের ঘর", highlight: "আমাদের ঘর", icon: "earth" },
        { at: "এর উপরিভাগের", layout: "progress-ring", headline: "উপরিভাগের বেশির ভাগই পানি", highlight: "পানি", stat: { value: "৭১%", label: "" }, icon: "droplets", transition: "slide-up" },
        { at: "বাকি অংশে", layout: "big-stat", headline: "কোটির বেশি মানুষ", highlight: "মানুষ", stat: { value: "৮০০", label: "" }, icon: "users", transition: "push" },
        { at: "বিষুবরেখায় আপনার", layout: "big-stat", headline: "কিলোমিটার প্রতি ঘণ্টায়", highlight: "প্রতি ঘণ্টায়", stat: { value: "১,৬৭০", label: "" }, icon: "gauge", transition: "slide-up" },
        { at: "পৃথিবী একটাই", layout: "quote", headline: "পৃথিবী একটাই", highlight: "একটাই", icon: "heart", transition: "iris" },
      ],
    },
  },
  {
    id: "year-in-blocks", kind: "business", themeId: "block-city", music: "uplift", captions: "word", energy: "max", cover: 1,
    blurb: { en: "A year in review that builds itself. Put in your own numbers.", bn: "নিজে নিজে গড়ে ওঠা বছরের হিসাব। নিজের সংখ্যাগুলো বসিয়ে নিন।" },
    en: {
      name: "Our year in review",
      script: `What a year. Let's build it block by block. We welcomed 1,200 new customers. In spring we had 20 orders a week, in summer 45, and in winter 80. You told us what to fix, and we listened. Faster delivery, a simpler shop, and real people on the phone. Thank you for building this with us. See you next year.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Our year, block by block", highlight: "block by block", icon: "building-2" },
        { at: "We welcomed", layout: "big-stat", headline: "new customers this year", highlight: "new customers", stat: { value: "1,200", label: "" }, icon: "users", transition: "split" },
        { at: "In spring", layout: "bar-chart", headline: "Orders every week", highlight: "every week", bars: [{ label: "Spring", value: 20 }, { label: "Summer", value: 45 }, { label: "Winter", value: 80 }], icon: "chart-column", transition: "push" },
        { at: "You told", layout: "feature-grid", headline: "You asked, we listened", highlight: "listened", items: ["Faster delivery", "A simpler shop", "Real people on the phone"], itemIcons: ["truck", "store", "headphones"], icon: "ear", transition: "split" },
        { at: "Thank you", layout: "cta", headline: "Thank you for this year", highlight: "Thank you", button: "See you next year", icon: "heart", transition: "zoom-pop" },
      ],
    },
    bn: {
      name: "আমাদের বছরের হিসাব",
      script: `দারুণ একটা বছর গেল। চলুন ব্লক ধরে ধরে গড়ি। নতুন ক্রেতা পেয়েছি ১,২০০ জন। বসন্তে সপ্তাহে অর্ডার ছিল ২০টি, গ্রীষ্মে ৪৫টি, আর শীতে ৮০টি। আপনারা বলেছেন কী ঠিক করতে হবে, আমরা শুনেছি। আরও দ্রুত ডেলিভারি, সহজ দোকান, আর ফোনে সত্যিকারের মানুষ। পাশে থাকার জন্য ধন্যবাদ। দেখা হবে আগামী বছর।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "ব্লকে ব্লকে আমাদের বছর", highlight: "ব্লকে ব্লকে", icon: "building-2" },
        { at: "নতুন ক্রেতা", layout: "big-stat", headline: "জন নতুন ক্রেতা এ বছর", highlight: "নতুন ক্রেতা", stat: { value: "১,২০০", label: "" }, icon: "users", transition: "split" },
        { at: "বসন্তে সপ্তাহে", layout: "bar-chart", headline: "প্রতি সপ্তাহের অর্ডার", highlight: "প্রতি সপ্তাহের", bars: [{ label: "বসন্ত", value: 20 }, { label: "গ্রীষ্ম", value: 45 }, { label: "শীত", value: 80 }], icon: "chart-column", transition: "push" },
        { at: "আপনারা বলেছেন", layout: "feature-grid", headline: "আপনারা বলেছেন, আমরা শুনেছি", highlight: "শুনেছি", items: ["দ্রুত ডেলিভারি", "সহজ দোকান", "ফোনে সত্যিকারের মানুষ"], itemIcons: ["truck", "store", "headphones"], icon: "ear", transition: "split" },
        { at: "পাশে থাকার", layout: "cta", headline: "পাশে থাকার জন্য ধন্যবাদ", highlight: "ধন্যবাদ", button: "দেখা হবে আগামী বছর", icon: "heart", transition: "zoom-pop" },
      ],
    },
  },
];
