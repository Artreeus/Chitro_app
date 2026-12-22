import type { Template } from "./templates";

/** The newest starter videos: 3D worlds, and wheels, gifts, card rings and cubes that people can touch. */
export const SPACE_TEMPLATES: Template[] = [
  {
    id: "lucky-wheel", kind: "business", themeId: "game-world", music: "playful", captions: "boxed", energy: "max", cover: 1,
    blurb: { en: "Customers spin a wheel and win a discount. Every viewer gets their own result.", bn: "ক্রেতা চাকা ঘুরিয়ে জিতে নেন ছাড়। প্রত্যেকের ফল আলাদা।" },
    en: {
      name: "Spin to win",
      script: `Today, luck decides what you get. Give the wheel a spin, and watch where it stops. Round and round it goes. Ten percent off, free delivery, or a little gift? And there it is! This one is yours. Just three steps. Take a screenshot. Show it at our shop. Enjoy it before Friday. Come in today, and bring a friend.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Luck decides what you get", highlight: "Luck", icon: "clover" },
        { at: "Give the", layout: "wheel", headline: "Give it a spin", highlight: "spin", items: ["10% off", "Free delivery", "A little gift", "5% off", "Free wrapping", "20% off"], itemIcons: ["percent", "truck", "gift", "tag", "ribbon", "star"], answer: 1, icon: "gamepad-2", transition: "tiles" },
        { at: "And there", layout: "hero-title", headline: "You won {prize}", subtitle: "This one is yours", highlight: "{prize}", icon: "trophy", transition: "flash" },
        { at: "Just three", layout: "steps", headline: "How to use it", highlight: "use it", items: ["Take a screenshot", "Show it at our shop", "Enjoy it before Friday"], icon: "list-checks", transition: "tiles" },
        { at: "Come in", layout: "cta", headline: "Come in today", highlight: "today", button: "Find our shop", icon: "store", transition: "push" },
      ],
    },
    bn: {
      name: "চাকা ঘোরান, জিতে নিন",
      script: `আজ কী পাবেন, ঠিক করবে ভাগ্য। চাকাটি ঘোরান, আর দেখুন কোথায় থামে। ঘুরছে তো ঘুরছেই। দশ শতাংশ ছাড়, ফ্রি ডেলিভারি, নাকি ছোট্ট উপহার? এই তো! এটা এখন আপনার। মাত্র তিনটি ধাপ। স্ক্রিনশট নিন। দোকানে দেখান। শুক্রবারের আগেই নিয়ে যান। আজই চলে আসুন, সঙ্গে আনুন বন্ধুকেও।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "আজ ঠিক করবে ভাগ্য", highlight: "ভাগ্য", icon: "clover" },
        { at: "চাকাটি ঘোরান", layout: "wheel", headline: "চাকাটি ঘোরান", highlight: "ঘোরান", items: ["১০% ছাড়", "ফ্রি ডেলিভারি", "ছোট্ট উপহার", "৫% ছাড়", "ফ্রি র‍্যাপিং", "২০% ছাড়"], itemIcons: ["percent", "truck", "gift", "tag", "ribbon", "star"], answer: 1, icon: "gamepad-2", transition: "tiles" },
        { at: "এই তো", layout: "hero-title", headline: "আপনি জিতেছেন {prize}", subtitle: "এটা এখন আপনার", highlight: "{prize}", icon: "trophy", transition: "flash" },
        { at: "মাত্র তিনটি", layout: "steps", headline: "যেভাবে নেবেন", highlight: "নেবেন", items: ["স্ক্রিনশট নিন", "দোকানে দেখান", "শুক্রবারের আগেই নিয়ে যান"], icon: "list-checks", transition: "tiles" },
        { at: "আজই চলে", layout: "cta", headline: "আজই চলে আসুন", highlight: "আজই", button: "দোকানের ঠিকানা", icon: "store", transition: "push" },
      ],
    },
  },
  {
    id: "deep-sea", kind: "learning", themeId: "deep-sea", music: "calm", captions: "pill", energy: "lively", cover: 1,
    blurb: { en: "Dive through the zones of the sea. Viewers turn the cards, then answer a question.", bn: "সাগরের স্তরে স্তরে ডুব। দর্শক কার্ড ঘোরান, তারপর উত্তর দেন একটি প্রশ্নের।" },
    en: {
      name: "How deep is the sea?",
      script: `How deep does the sea go? Let's dive and find out. First comes the sunlight zone, down to two hundred metres. Fish, turtles and corals live here. Next is the twilight zone, down to one thousand metres. Only a little blue light is left. Then the midnight zone, down to four thousand metres. It is completely dark, and some animals make their own light. The deepest place of all is the Mariana Trench, almost eleven kilometres down. Now a question. How many hearts does an octopus have? One, two or three? It has three. Follow for more stories from the sea.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "How deep does the sea go?", subtitle: "Let's dive and find out", highlight: "deep", icon: "waves" },
        { at: "First comes", layout: "carousel", headline: "Three zones, one sea", highlight: "Three zones", items: ["Sunlight zone", "Twilight zone", "Midnight zone"], details: ["0 to 200 m. Fish, turtles and corals.", "200 to 1,000 m. A little blue light.", "1,000 to 4,000 m. No sunlight at all."], itemIcons: ["sun", "sunset", "moon"], icon: "layers", transition: "liquid" },
        { at: "The deepest", layout: "big-stat", headline: "The Mariana Trench is almost this deep", highlight: "Mariana Trench", stat: { value: "11 km", label: "" }, icon: "anchor", transition: "slide-up" },
        { at: "Now a", layout: "quiz", headline: "How many hearts does an octopus have?", highlight: "octopus", items: ["One", "Two", "Three"], answer: 2, icon: "heart", transition: "liquid" },
        { at: "Follow for", layout: "cta", headline: "More stories from the sea", highlight: "the sea", button: "Follow", icon: "fish", transition: "slide-up" },
      ],
    },
    bn: {
      name: "সাগর কত গভীর?",
      script: `সাগর কত গভীর? চলুন, ডুব দিয়ে দেখি। প্রথমে আলোর স্তর, দুইশ মিটার পর্যন্ত। এখানে থাকে মাছ, কচ্ছপ আর প্রবাল। এরপর গোধূলির স্তর, এক হাজার মিটার পর্যন্ত। এখানে পৌঁছায় শুধু সামান্য নীল আলো। তারপর আঁধারের স্তর, চার হাজার মিটার পর্যন্ত। সূর্যের আলো একটুও নেই, কিছু প্রাণী নিজেই আলো জ্বালে। সবচেয়ে গভীর জায়গা মারিয়ানা ট্রেঞ্চ, প্রায় এগারো কিলোমিটার নিচে। এবার বলুন তো। অক্টোপাসের হৃৎপিণ্ড কয়টি? একটি, দুটি নাকি তিনটি? উত্তর হলো তিনটি। সাগরের আরও গল্প পেতে ফলো করুন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "সাগর কত গভীর?", subtitle: "চলুন, ডুব দিয়ে দেখি", highlight: "গভীর", icon: "waves" },
        { at: "প্রথমে আলোর", layout: "carousel", headline: "এক সাগর, তিন স্তর", highlight: "তিন স্তর", items: ["আলোর স্তর", "গোধূলির স্তর", "আঁধারের স্তর"], details: ["০ থেকে ২০০ মিটার। মাছ, কচ্ছপ আর প্রবাল।", "২০০ থেকে ১,০০০ মিটার। সামান্য নীল আলো।", "১,০০০ থেকে ৪,০০০ মিটার। সূর্যের আলো নেই।"], itemIcons: ["sun", "sunset", "moon"], icon: "layers", transition: "liquid" },
        { at: "সবচেয়ে গভীর", layout: "big-stat", headline: "মারিয়ানা ট্রেঞ্চ প্রায় এতটাই গভীর", highlight: "মারিয়ানা ট্রেঞ্চ", stat: { value: "১১ কিমি", label: "" }, icon: "anchor", transition: "slide-up" },
        { at: "এবার বলুন", layout: "quiz", headline: "অক্টোপাসের হৃৎপিণ্ড কয়টি?", highlight: "অক্টোপাসের", items: ["একটি", "দুটি", "তিনটি"], answer: 2, icon: "heart", transition: "liquid" },
        { at: "সাগরের আরও", layout: "cta", headline: "সাগরের আরও গল্প", highlight: "সাগরের", button: "ফলো করুন", icon: "fish", transition: "slide-up" },
      ],
    },
  },
  {
    id: "wedding-invite", kind: "occasion", themeId: "satin-ribbon", music: "calm", captions: "classic", energy: "calm", cover: 1,
    blurb: { en: "A wedding card in satin and gold. Guests turn the ring to see each day.", bn: "সাটিন আর সোনায় মোড়া বিয়ের কার্ড। অতিথি ঘুরিয়ে দেখেন প্রতিটি দিনের আয়োজন।" },
    en: {
      name: "Wedding invitation",
      script: `With love and joy, we invite you. Nadia and Arif are getting married. Gaye holud is on Wednesday evening. The wedding is on Friday. And the reception is on Sunday afternoon. Come with your family, and bring your blessings. Will you be there? Please let us know today.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "You are invited", subtitle: "With love and joy", highlight: "invited", icon: "mail-open" },
        { at: "Nadia and", layout: "hero-title", headline: "Nadia and Arif", subtitle: "are getting married", highlight: "and", icon: "gem", transition: "iris" },
        { at: "Gaye holud", layout: "carousel", headline: "Three days of joy", highlight: "joy", items: ["Gaye holud", "The wedding", "The reception"], details: ["Wednesday, 10 February, 6 pm", "Friday, 12 February, 7 pm", "Sunday, 14 February, 1 pm"], itemIcons: ["flower-2", "gem", "utensils"], icon: "calendar-heart", transition: "iris" },
        { at: "Come with", layout: "kinetic-text", headline: "Come with your family, and bring your blessings", highlight: "family blessings", icon: "heart-handshake", transition: "fade" },
        { at: "Will you", layout: "cta", headline: "Will you be there?", highlight: "you", button: "Yes, I will come", icon: "heart", transition: "iris" },
      ],
    },
    bn: {
      name: "বিয়ের নিমন্ত্রণ",
      script: `ভালোবাসা আর আনন্দ নিয়ে আপনাকে নিমন্ত্রণ। নাদিয়া ও আরিফের শুভ বিবাহ। গায়ে হলুদ বুধবার সন্ধ্যায়। বিয়ের অনুষ্ঠান শুক্রবার। আর বউভাত রবিবার দুপুরে। সপরিবারে আসবেন, সঙ্গে আনবেন আপনার দোয়া। আপনি আসছেন তো? আজই আমাদের জানিয়ে দিন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "আপনাকে নিমন্ত্রণ", subtitle: "ভালোবাসা আর আনন্দ নিয়ে", highlight: "নিমন্ত্রণ", icon: "mail-open" },
        { at: "নাদিয়া ও", layout: "hero-title", headline: "নাদিয়া ও আরিফ", subtitle: "শুভ বিবাহ", highlight: "ও", icon: "gem", transition: "iris" },
        { at: "গায়ে হলুদ", layout: "carousel", headline: "তিন দিনের আনন্দ", highlight: "আনন্দ", items: ["গায়ে হলুদ", "বিয়ের অনুষ্ঠান", "বউভাত"], details: ["বুধবার, ১০ ফেব্রুয়ারি, সন্ধ্যা ৬টা", "শুক্রবার, ১২ ফেব্রুয়ারি, সন্ধ্যা ৭টা", "রবিবার, ১৪ ফেব্রুয়ারি, দুপুর ১টা"], itemIcons: ["flower-2", "gem", "utensils"], icon: "calendar-heart", transition: "iris" },
        { at: "সপরিবারে আসবেন", layout: "kinetic-text", headline: "সপরিবারে আসবেন, সঙ্গে আনবেন আপনার দোয়া", highlight: "সপরিবারে দোয়া", icon: "heart-handshake", transition: "fade" },
        { at: "আপনি আসছেন", layout: "cta", headline: "আপনি আসছেন তো?", highlight: "আপনি", button: "হ্যাঁ, আসছি", icon: "heart", transition: "iris" },
      ],
    },
  },
  {
    id: "surprise-gift", kind: "occasion", themeId: "soap-bubbles", music: "playful", captions: "pill", energy: "lively", cover: 1,
    blurb: { en: "Three boxes and one surprise. The person you send it to opens one.", bn: "তিনটি বাক্স, একটি চমক। যাকে পাঠাবেন, সে নিজেই খুলবে একটি।" },
    en: {
      name: "Open a surprise",
      script: `There is something here for you. Three boxes, one surprise. Which one will you open? Take your time. This one? Let's see what is inside! It is yours, with love. You make ordinary days a little brighter. Never forget that. Now send a box to someone you love.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Something here is for you", subtitle: "Three boxes, one surprise", highlight: "for you", icon: "gift" },
        { at: "Which one", layout: "gift-box", headline: "Which one will you open?", highlight: "open", items: ["Dinner, on me", "A day out together", "Your favourite cake"], itemIcons: ["utensils", "tree-palm", "cake"], answer: 1, icon: "gift", transition: "liquid" },
        { at: "It is", layout: "hero-title", headline: "Yours: {prize}", subtitle: "With love", highlight: "{prize}", icon: "heart", transition: "zoom-pop" },
        { at: "You make", layout: "quote", headline: "You make ordinary days a little brighter", highlight: "brighter", attribution: "From me, to you", icon: "sun", transition: "liquid" },
        { at: "Now send", layout: "cta", headline: "Send a box to someone you love", highlight: "someone you love", button: "Share the surprise", icon: "send", transition: "liquid" },
      ],
    },
    bn: {
      name: "চমকের বাক্স",
      script: `এখানে আপনার জন্য কিছু আছে। তিনটি বাক্স, একটি চমক। কোনটি খুলবেন? ভেবে নিন। এটা? চলুন দেখি, ভেতরে কী আছে! ভালোবাসাসহ এটা আপনার। আপনি পাশে থাকলে সাধারণ দিনও উজ্জ্বল হয়ে ওঠে। কথাটা মনে রাখবেন। এবার একটি বাক্স পাঠান প্রিয় কাউকে।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "এখানে আপনার জন্য কিছু আছে", subtitle: "তিনটি বাক্স, একটি চমক", highlight: "আপনার জন্য", icon: "gift" },
        { at: "কোনটি খুলবেন", layout: "gift-box", headline: "কোনটি খুলবেন?", highlight: "খুলবেন", items: ["আমার পক্ষ থেকে ডিনার", "একসঙ্গে একটা দিন", "পছন্দের কেক"], itemIcons: ["utensils", "tree-palm", "cake"], answer: 1, icon: "gift", transition: "liquid" },
        { at: "ভালোবাসাসহ এটা", layout: "hero-title", headline: "আপনার জন্য {prize}", subtitle: "ভালোবাসাসহ", highlight: "{prize}", icon: "heart", transition: "zoom-pop" },
        { at: "আপনি পাশে", layout: "quote", headline: "আপনি পাশে থাকলে সাধারণ দিনও উজ্জ্বল", highlight: "উজ্জ্বল", attribution: "আমার কথা, আপনার জন্য", icon: "sun", transition: "liquid" },
        { at: "এবার একটি", layout: "cta", headline: "একটি বাক্স পাঠান প্রিয় কাউকে", highlight: "প্রিয় কাউকে", button: "চমকটি শেয়ার করুন", icon: "send", transition: "liquid" },
      ],
    },
  },
  {
    id: "thirsty-crow", kind: "story", themeId: "paper-village", music: "playful", captions: "classic", energy: "lively", cover: 2,
    blurb: { en: "The old tale of the thirsty crow, in a pop-up village. The child decides what it does.", bn: "কাগজের গ্রামে তৃষ্ণার্ত কাকের সেই গল্প। কাক কী করবে, ঠিক করে শিশু নিজেই।" },
    en: {
      name: "The thirsty crow",
      script: `One hot afternoon, a crow was very thirsty. It flew over the village, looking for water. At last it found a pot, but the water was too low to reach. What should the crow do? Fly away, or find a way? If it flies away, it stays thirsty. So it thinks again. It drops a pebble into the pot. Then another, and another. And slowly, the water rises. The crow drinks, and flies home happy. A little thinking can solve a big problem. Tell this story to someone small.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "The thirsty crow", subtitle: "One hot afternoon", highlight: "thirsty", icon: "bird" },
        { at: "It flew", layout: "kinetic-text", headline: "It flew over the village, looking for water", highlight: "village water", icon: "droplets", transition: "push" },
        { at: "What should", layout: "choice", headline: "What should the crow do?", highlight: "crow", items: ["Fly away", "Find a way"], itemIcons: ["wind", "lightbulb"], goto: ["#4", "#5"], icon: "bird", transition: "push" },
        { at: "If it", layout: "hero-title", headline: "Still thirsty", subtitle: "So it thinks again", highlight: "Still", icon: "sun", transition: "push" },
        { at: "It drops", layout: "steps", headline: "Pebble by pebble", highlight: "Pebble", items: ["Drop a pebble", "Then another", "The water rises"], icon: "glass-water", transition: "push" },
        { at: "The crow", layout: "hero-title", headline: "The crow drinks, and flies home", highlight: "flies home", icon: "feather", transition: "push" },
        { at: "A little", layout: "quote", headline: "A little thinking can solve a big problem", highlight: "little thinking", attribution: "From an old fable of Aesop", icon: "lightbulb", transition: "wipe" },
        { at: "Tell this", layout: "cta", headline: "Tell it to someone small", highlight: "someone small", button: "Share the story", icon: "book-open", transition: "push" },
      ],
    },
    bn: {
      name: "তৃষ্ণার্ত কাক",
      script: `এক গরমের দুপুরে একটি কাক খুব তৃষ্ণার্ত ছিল। গ্রামের ওপর দিয়ে উড়ে উড়ে সে পানি খুঁজছিল। শেষে পেল একটি কলসি, কিন্তু পানি একেবারে তলায়। কাকটি এখন কী করবে? উড়ে চলে যাবে, নাকি উপায় খুঁজবে? উড়ে গেলে তৃষ্ণা মিটবে না। তাই সে আবার ভাবল। একটি নুড়ি ফেলল কলসিতে। তারপর আরেকটি, তারপর আরও। আর ধীরে ধীরে পানি উঠে এল। কাকটি পানি খেল, আর খুশি মনে উড়ে গেল। একটু ভাবলেই বড় সমস্যার সমাধান মেলে। গল্পটি ছোট কাউকে শোনান।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "তৃষ্ণার্ত কাক", subtitle: "এক গরমের দুপুরে", highlight: "তৃষ্ণার্ত", icon: "bird" },
        { at: "গ্রামের ওপর", layout: "kinetic-text", headline: "গ্রামের ওপর দিয়ে উড়ে সে পানি খুঁজছিল", highlight: "গ্রামের পানি", icon: "droplets", transition: "push" },
        { at: "কাকটি এখন", layout: "choice", headline: "কাকটি এখন কী করবে?", highlight: "কাকটি", items: ["উড়ে চলে যাবে", "উপায় খুঁজবে"], itemIcons: ["wind", "lightbulb"], goto: ["#4", "#5"], icon: "bird", transition: "push" },
        { at: "উড়ে গেলে", layout: "hero-title", headline: "তৃষ্ণা রয়েই গেল", subtitle: "তাই সে আবার ভাবল", highlight: "তৃষ্ণা", icon: "sun", transition: "push" },
        { at: "একটি নুড়ি", layout: "steps", headline: "একটির পর একটি নুড়ি", highlight: "নুড়ি", items: ["একটি নুড়ি ফেলল", "তারপর আরেকটি", "পানি উঠে এল"], icon: "glass-water", transition: "push" },
        { at: "কাকটি পানি", layout: "hero-title", headline: "পানি খেয়ে কাক উড়ে গেল", highlight: "উড়ে গেল", icon: "feather", transition: "push" },
        { at: "একটু ভাবলেই", layout: "quote", headline: "একটু ভাবলেই বড় সমস্যার সমাধান মেলে", highlight: "একটু ভাবলেই", attribution: "ঈশপের পুরোনো গল্প থেকে", icon: "lightbulb", transition: "wipe" },
        { at: "গল্পটি ছোট", layout: "cta", headline: "গল্পটি ছোট কাউকে শোনান", highlight: "ছোট কাউকে", button: "গল্পটি শেয়ার করুন", icon: "book-open", transition: "push" },
      ],
    },
  },
  {
    id: "new-year", kind: "occasion", themeId: "night-fireworks", music: "epic", captions: "glow", energy: "max", cover: 1,
    blurb: { en: "Three, two, one, and the sky lights up over the city.", bn: "তিন, দুই, এক, আর শহরের আকাশ ভরে ওঠে আলোয়।" },
    en: {
      name: "Happy New Year",
      script: `Look up. The old year is almost over. Are you ready? Three. Two. One. Happy New Year! Here is to new mornings, new friends and new stories. May this year be kind to you, and to everyone you love. Send this to someone who made your year better.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "The old year is almost over", subtitle: "Look up", highlight: "almost over", icon: "clock" },
        { at: "Are you", layout: "countdown", headline: "Happy New Year!", subtitle: "Are you ready?", highlight: "New Year", stat: { value: "3", label: "" }, icon: "party-popper", transition: "flash" },
        { at: "Here is", layout: "cube", headline: "Here is to everything new", highlight: "new", items: ["New mornings", "New friends", "New stories"], itemIcons: ["sunrise", "users", "book-open"], icon: "sparkles", transition: "push" },
        { at: "May this", layout: "quote", headline: "May this year be kind to you", highlight: "kind to you", attribution: "And to everyone you love", icon: "heart", transition: "flash" },
        { at: "Send this", layout: "cta", headline: "Send it to someone special", highlight: "someone special", button: "Share the joy", icon: "send", transition: "push" },
      ],
    },
    bn: {
      name: "শুভ নতুন বছর",
      script: `আকাশে তাকান। পুরোনো বছর প্রায় শেষ। আপনি প্রস্তুত তো? তিন। দুই। এক। শুভ নতুন বছর! আসুক নতুন সকাল, নতুন বন্ধু আর নতুন গল্প। নতুন বছর ভালো কাটুক আপনার, আর আপনার প্রিয় সবার। যিনি আপনার বছরটা সুন্দর করেছেন, তাঁকে পাঠিয়ে দিন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "পুরোনো বছর প্রায় শেষ", subtitle: "আকাশে তাকান", highlight: "প্রায় শেষ", icon: "clock" },
        { at: "আপনি প্রস্তুত", layout: "countdown", headline: "শুভ নতুন বছর!", subtitle: "আপনি প্রস্তুত তো?", highlight: "নতুন বছর", stat: { value: "৩", label: "" }, icon: "party-popper", transition: "flash" },
        { at: "আসুক নতুন", layout: "cube", headline: "আসুক নতুন সবকিছু", highlight: "নতুন", items: ["নতুন সকাল", "নতুন বন্ধু", "নতুন গল্প"], itemIcons: ["sunrise", "users", "book-open"], icon: "sparkles", transition: "push" },
        { at: "নতুন বছর ভালো", layout: "quote", headline: "নতুন বছর ভালো কাটুক আপনার", highlight: "ভালো কাটুক", attribution: "আর আপনার প্রিয় সবার", icon: "heart", transition: "flash" },
        { at: "যিনি আপনার", layout: "cta", headline: "প্রিয় কাউকে পাঠিয়ে দিন", highlight: "প্রিয় কাউকে", button: "আনন্দ ছড়িয়ে দিন", icon: "send", transition: "push" },
      ],
    },
  },
  {
    id: "product-in-3d", kind: "business", themeId: "satin-ribbon", music: "focus", captions: "reveal", energy: "lively", cover: 1,
    blurb: { en: "Your product on the sides of a cube. Buyers turn it, then see the price.", bn: "কিউবের চার দিকে আপনার পণ্যের গুণ। ক্রেতা ঘুরিয়ে দেখেন, তারপর দাম।" },
    en: {
      name: "See it from every side",
      script: `Turn it around, and look closely. This is our new water bottle. It stays cold all day, for twenty-four hours. It is very light, only three hundred grams. It never leaks, not even upside down. And it comes in four colours. All of this for nineteen dollars, with free delivery. Order yours today.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "See it from every side", subtitle: "Our new water bottle", highlight: "every side", icon: "milk" },
        { at: "It stays", layout: "cube", headline: "Four reasons to love it", highlight: "love it", items: ["Cold all day", "Very light", "Never leaks", "Four colours"], details: ["Cold drinks for 24 hours", "Only 300 grams", "Not even upside down", "Sand, leaf, sky and night"], itemIcons: ["snowflake", "feather", "droplets", "palette"], icon: "box", transition: "iris" },
        { at: "All of", layout: "price-card", headline: "The new bottle", stat: { value: "$19", label: "with free delivery" }, attribution: "$25", items: ["Cold for 24 hours", "Never leaks", "Two-year guarantee"], button: "Order now", icon: "tag", transition: "iris" },
        { at: "Order yours", layout: "cta", headline: "Order yours today", highlight: "today", button: "Order now", icon: "shopping-bag", transition: "iris" },
      ],
    },
    bn: {
      name: "চারদিক থেকে দেখুন",
      script: `ঘুরিয়ে ঘুরিয়ে ভালো করে দেখুন। এটি আমাদের নতুন পানির বোতল। ঠান্ডা থাকে সারা দিন, পুরো চব্বিশ ঘণ্টা। খুব হালকা, মাত্র তিনশ গ্রাম। পানি পড়ে না, উল্টো করলেও না। আর আছে চারটি রঙে। সব মিলিয়ে দাম বারোশ টাকা, ডেলিভারি ফ্রি। আজই অর্ডার করুন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "চারদিক থেকে দেখুন", subtitle: "আমাদের নতুন পানির বোতল", highlight: "চারদিক", icon: "milk" },
        { at: "ঠান্ডা থাকে", layout: "cube", headline: "ভালো লাগার চার কারণ", highlight: "ভালো লাগার", items: ["ঠান্ডা সারা দিন", "খুব হালকা", "পানি পড়ে না", "চারটি রঙে"], details: ["২৪ ঘণ্টা ঠান্ডা থাকে", "মাত্র ৩০০ গ্রাম", "উল্টো করলেও না", "বালু, পাতা, আকাশ, রাত"], itemIcons: ["snowflake", "feather", "droplets", "palette"], icon: "box", transition: "iris" },
        { at: "সব মিলিয়ে", layout: "price-card", headline: "নতুন বোতল", stat: { value: "৳১,২০০", label: "ডেলিভারি ফ্রি" }, attribution: "৳১,৫০০", items: ["২৪ ঘণ্টা ঠান্ডা", "পানি পড়ে না", "দুই বছরের গ্যারান্টি"], button: "অর্ডার করুন", icon: "tag", transition: "iris" },
        { at: "আজই অর্ডার", layout: "cta", headline: "আজই অর্ডার করুন", highlight: "আজই", button: "অর্ডার করুন", icon: "shopping-bag", transition: "iris" },
      ],
    },
  },
  {
    id: "app-tour", kind: "business", themeId: "soap-bubbles", music: "uplift", captions: "pop", energy: "lively", cover: 1,
    blurb: { en: "A ring of cards, one for each part of your app. People swipe through it.", bn: "আপনার অ্যাপের প্রতিটি অংশের জন্য একটি কার্ড। মানুষ আঙুল টেনে ঘুরিয়ে দেখে।" },
    en: {
      name: "Tour of an app",
      script: `Meet the app that keeps your day in order. Come, let's look around. The list, for everything you must do. The calendar, so nothing gets in the way. The timer, for quiet, focused work. And the report, to see how far you came. It is free to start, it has no ads, and your data stays on your phone. Download it today.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Your day, in order", subtitle: "Meet the app that helps", highlight: "in order", icon: "smartphone" },
        { at: "The list", layout: "carousel", headline: "Take a look around", highlight: "look", items: ["The list", "The calendar", "The timer", "The report"], details: ["Everything you must do", "Nothing gets in the way", "Quiet, focused work", "See how far you came"], itemIcons: ["list-checks", "calendar", "timer", "chart-line"], icon: "layers", transition: "liquid" },
        { at: "It is", layout: "feature-grid", headline: "Easy to trust", highlight: "trust", items: ["Free to start", "No ads", "Data stays on your phone"], itemIcons: ["gift", "circle-off", "shield-check"], icon: "shield-check", transition: "liquid" },
        { at: "Download it", layout: "cta", headline: "Download it today", highlight: "today", button: "Get the app", icon: "download", transition: "liquid" },
      ],
    },
    bn: {
      name: "অ্যাপ ঘুরে দেখা",
      script: `দিন গুছিয়ে রাখার অ্যাপটির সঙ্গে পরিচিত হোন। চলুন, ঘুরে দেখি। তালিকা, যেখানে থাকে সব কাজ। ক্যালেন্ডার, যাতে সময় নিয়ে ঝামেলা না হয়। টাইমার, মন দিয়ে কাজ করার জন্য। আর রিপোর্ট, কতটা এগোলেন তা দেখতে। শুরু করা ফ্রি, বিজ্ঞাপন নেই, আর তথ্য থাকে আপনার ফোনেই। আজই নামিয়ে নিন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "গুছিয়ে নিন আপনার দিন", subtitle: "পরিচিত হোন অ্যাপটির সঙ্গে", highlight: "গুছিয়ে নিন", icon: "smartphone" },
        { at: "তালিকা যেখানে", layout: "carousel", headline: "ঘুরে দেখুন", highlight: "ঘুরে", items: ["তালিকা", "ক্যালেন্ডার", "টাইমার", "রিপোর্ট"], details: ["এখানে থাকে সব কাজ", "সময় নিয়ে ঝামেলা নেই", "মন দিয়ে কাজ", "কতটা এগোলেন"], itemIcons: ["list-checks", "calendar", "timer", "chart-line"], icon: "layers", transition: "liquid" },
        { at: "শুরু করা", layout: "feature-grid", headline: "ভরসা করা সহজ", highlight: "ভরসা", items: ["শুরু করা ফ্রি", "বিজ্ঞাপন নেই", "তথ্য থাকে আপনার ফোনেই"], itemIcons: ["gift", "circle-off", "shield-check"], icon: "shield-check", transition: "liquid" },
        { at: "আজই নামিয়ে", layout: "cta", headline: "আজই নামিয়ে নিন", highlight: "আজই", button: "অ্যাপটি নিন", icon: "download", transition: "liquid" },
      ],
    },
  },
  {
    id: "bangladesh-quiz", kind: "learning", themeId: "game-world", music: "playful", captions: "boxed", energy: "max", cover: 1,
    blurb: { en: "Three levels, three questions about Bangladesh, and a score at the end.", bn: "তিনটি ধাপ, বাংলাদেশ নিয়ে তিনটি প্রশ্ন, শেষে স্কোর।" },
    en: {
      name: "Bangladesh quiz",
      script: `How well do you know Bangladesh? Three levels. Let's play. Level one. What is the national flower? The rose, the water lily or the sunflower? It is the water lily. Level two. What is the national fruit? The mango, the banana or the jackfruit? It is the jackfruit. Level three. Where is the longest sea beach? Cox's Bazar, Kuakata or Patenga? It is Cox's Bazar, about one hundred and twenty kilometres long. Game over! Here is your score. Send it to a friend, and see who knows more.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "How well do you know Bangladesh?", subtitle: "Three levels. Let's play.", highlight: "Bangladesh", icon: "gamepad-2" },
        { at: "Level one", layout: "quiz", headline: "What is the national flower?", highlight: "flower", items: ["Rose", "Water lily", "Sunflower"], answer: 1, icon: "flower-2", transition: "tiles" },
        { at: "Level two", layout: "quiz", headline: "What is the national fruit?", highlight: "fruit", items: ["Mango", "Banana", "Jackfruit"], answer: 2, icon: "apple", transition: "push" },
        { at: "Level three", layout: "quiz", headline: "Where is the longest sea beach?", highlight: "sea beach", items: ["Cox's Bazar", "Kuakata", "Patenga"], answer: 0, icon: "waves", transition: "tiles" },
        { at: "Game over", layout: "hero-title", headline: "You got {score} of {total}", subtitle: "Can a friend beat you?", highlight: "{score}", icon: "trophy", transition: "flash" },
        { at: "Send it", layout: "cta", headline: "Who knows more?", highlight: "more", button: "Challenge a friend", icon: "swords", transition: "push" },
      ],
    },
    bn: {
      name: "বাংলাদেশ কুইজ",
      script: `বাংলাদেশকে আপনি কতটা চেনেন? তিনটি ধাপ। চলুন খেলি। প্রথম ধাপ। আমাদের জাতীয় ফুল কোনটি? গোলাপ, শাপলা নাকি সূর্যমুখী? উত্তর হলো শাপলা। দ্বিতীয় ধাপ। জাতীয় ফল কোনটি? আম, কলা নাকি কাঁঠাল? উত্তর হলো কাঁঠাল। তৃতীয় ধাপ। দেশের সবচেয়ে লম্বা সমুদ্রসৈকত কোনটি? কক্সবাজার, কুয়াকাটা নাকি পতেঙ্গা? উত্তর হলো কক্সবাজার, প্রায় একশ বিশ কিলোমিটার লম্বা। খেলা শেষ! এই যে আপনার স্কোর। বন্ধুকে পাঠিয়ে দেখুন, কে বেশি জানে।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "বাংলাদেশকে কতটা চেনেন?", subtitle: "তিনটি ধাপ, চলুন খেলি", highlight: "বাংলাদেশকে", icon: "gamepad-2" },
        { at: "প্রথম ধাপ", layout: "quiz", headline: "আমাদের জাতীয় ফুল কোনটি?", highlight: "জাতীয় ফুল", items: ["গোলাপ", "শাপলা", "সূর্যমুখী"], answer: 1, icon: "flower-2", transition: "tiles" },
        { at: "দ্বিতীয় ধাপ", layout: "quiz", headline: "জাতীয় ফল কোনটি?", highlight: "জাতীয় ফল", items: ["আম", "কলা", "কাঁঠাল"], answer: 2, icon: "apple", transition: "push" },
        { at: "তৃতীয় ধাপ", layout: "quiz", headline: "সবচেয়ে লম্বা সমুদ্রসৈকত কোনটি?", highlight: "সমুদ্রসৈকত", items: ["কক্সবাজার", "কুয়াকাটা", "পতেঙ্গা"], answer: 0, icon: "waves", transition: "tiles" },
        { at: "খেলা শেষ", layout: "hero-title", headline: "{total} এর মধ্যে {score} পেলেন", subtitle: "বন্ধু কি আপনাকে হারাতে পারবে?", highlight: "{score}", icon: "trophy", transition: "flash" },
        { at: "বন্ধুকে পাঠিয়ে", layout: "cta", headline: "কে বেশি জানে?", highlight: "বেশি", button: "বন্ধুকে চ্যালেঞ্জ দিন", icon: "swords", transition: "push" },
      ],
    },
  },
  {
    id: "todays-menu", kind: "business", themeId: "paper-village", music: "playful", captions: "classic", energy: "lively", cover: 1,
    blurb: { en: "Today's dishes on cards that turn, with prices and opening hours.", bn: "ঘুরে ঘুরে আসে আজকের খাবার, সঙ্গে দাম আর খোলার সময়।" },
    en: {
      name: "Today's menu",
      script: `Good afternoon. Here is what is cooking today. Mustard hilsa, with plain rice. Beef bhuna, cooked slowly. Vegetable khichuri, hot from the pot. And sweet rice pudding to finish. Lunch is from twelve to four, every day but Monday. Come in, or call us and we bring it to you.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "What is cooking today?", subtitle: "Good afternoon", highlight: "cooking", icon: "cooking-pot" },
        { at: "Mustard hilsa", layout: "carousel", headline: "Today's menu", highlight: "Today's", items: ["Mustard hilsa", "Beef bhuna", "Vegetable khichuri", "Rice pudding"], details: ["With plain rice. $8", "Cooked slowly. $9", "Hot from the pot. $5", "Sweet, to finish. $3"], itemIcons: ["fish", "beef", "soup", "dessert"], icon: "utensils", transition: "push" },
        { at: "Lunch is", layout: "big-stat", headline: "Lunch, every day but Monday", highlight: "every day", stat: { value: "12 to 4", label: "" }, icon: "clock", transition: "push" },
        { at: "Come in", layout: "cta", headline: "Come in, or call us", highlight: "call us", button: "Call now", icon: "phone", transition: "push" },
      ],
    },
    bn: {
      name: "আজকের মেনু",
      script: `শুভ দুপুর। দেখে নিন আজ কী রান্না হচ্ছে। সরিষা ইলিশ, সঙ্গে সাদা ভাত। গরুর ভুনা, ধীরে ধীরে রান্না। সবজি খিচুড়ি, হাঁড়ি থেকে গরম গরম। আর শেষে মিষ্টি পায়েস। দুপুরের খাবার বারোটা থেকে চারটা, সোমবার বাদে প্রতিদিন। চলে আসুন, অথবা ফোন করুন, আমরাই পৌঁছে দেব।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "আজ কী রান্না হচ্ছে?", subtitle: "শুভ দুপুর", highlight: "রান্না", icon: "cooking-pot" },
        { at: "সরিষা ইলিশ", layout: "carousel", headline: "আজকের মেনু", highlight: "আজকের", items: ["সরিষা ইলিশ", "গরুর ভুনা", "সবজি খিচুড়ি", "মিষ্টি পায়েস"], details: ["সঙ্গে সাদা ভাত। ৳৩২০", "ধীরে ধীরে রান্না। ৳৩৫০", "গরম গরম। ৳১৮০", "শেষ পাতে। ৳৯০"], itemIcons: ["fish", "beef", "soup", "dessert"], icon: "utensils", transition: "push" },
        { at: "দুপুরের খাবার", layout: "big-stat", headline: "দুপুরের খাবার, সোমবার বাদে প্রতিদিন", highlight: "প্রতিদিন", stat: { value: "১২টা–৪টা", label: "" }, icon: "clock", transition: "push" },
        { at: "চলে আসুন", layout: "cta", headline: "চলে আসুন, বা ফোন করুন", highlight: "ফোন করুন", button: "ফোন করুন", icon: "phone", transition: "push" },
      ],
    },
  },
  {
    id: "one-calm-minute", kind: "story", themeId: "deep-sea", music: "calm", captions: "classic", energy: "calm", cover: 0,
    blurb: { en: "A short breathing break under water. Viewers can ask for one more round.", bn: "পানির নিচে ছোট্ট একটু দম নেওয়া। চাইলে আরেকবার করা যায়।" },
    en: {
      name: "One calm minute",
      script: `Stop for one minute. Let your shoulders drop. Breathe in. Four, three, two, one. Hold it softly. Now breathe out. Six, five, four, three, two, one. Well done. How do you feel? Calm, or one more round? Notice one sound around you. Notice one thing you are thankful for. Come back any time you need it.`,
      scenes: [
        { at: "", layout: "hero-title", headline: "One calm minute", subtitle: "Let your shoulders drop", highlight: "calm", icon: "waves" },
        { at: "Breathe in", layout: "countdown", headline: "Hold it softly", subtitle: "Breathe in", highlight: "softly", stat: { value: "4", label: "" }, icon: "wind", transition: "liquid" },
        { at: "Now breathe", layout: "countdown", headline: "Well done", subtitle: "Breathe out", highlight: "Well", stat: { value: "6", label: "" }, icon: "wind", transition: "liquid" },
        { at: "How do", layout: "choice", headline: "How do you feel?", highlight: "feel", items: ["Calm", "One more round"], itemIcons: ["smile", "refresh-cw"], goto: ["#5", "#2"], icon: "heart", transition: "liquid" },
        { at: "Notice one", layout: "bullet-list", headline: "Now notice", highlight: "notice", items: ["One sound around you", "One thing you are thankful for"], icon: "ear", transition: "liquid" },
        { at: "Come back", layout: "cta", headline: "Come back any time", highlight: "any time", button: "Save for later", icon: "bookmark", transition: "fade" },
      ],
    },
    bn: {
      name: "এক মিনিটের শান্তি",
      script: `এক মিনিটের জন্য থামুন। কাঁধ দুটো ঢিলে করে দিন। শ্বাস নিন। চার, তিন, দুই, এক। আলতো করে ধরে রাখুন। এবার শ্বাস ছাড়ুন। ছয়, পাঁচ, চার, তিন, দুই, এক। খুব ভালো। এখন কেমন লাগছে? শান্ত, নাকি আরেকবার করবেন? খেয়াল করুন চারপাশের একটি শব্দ। ভাবুন এমন একটি জিনিস, যার জন্য আপনি কৃতজ্ঞ। যখন দরকার, আবার চলে আসবেন।`,
      scenes: [
        { at: "", layout: "hero-title", headline: "এক মিনিটের শান্তি", subtitle: "কাঁধ দুটো ঢিলে করে দিন", highlight: "শান্তি", icon: "waves" },
        { at: "শ্বাস নিন", layout: "countdown", headline: "আলতো করে ধরে রাখুন", subtitle: "শ্বাস নিন", highlight: "ধরে রাখুন", stat: { value: "৪", label: "" }, icon: "wind", transition: "liquid" },
        { at: "এবার শ্বাস", layout: "countdown", headline: "খুব ভালো", subtitle: "শ্বাস ছাড়ুন", highlight: "ভালো", stat: { value: "৬", label: "" }, icon: "wind", transition: "liquid" },
        { at: "এখন কেমন", layout: "choice", headline: "এখন কেমন লাগছে?", highlight: "কেমন", items: ["শান্ত", "আরেকবার করি"], itemIcons: ["smile", "refresh-cw"], goto: ["#5", "#2"], icon: "heart", transition: "liquid" },
        { at: "খেয়াল করুন", layout: "bullet-list", headline: "এবার খেয়াল করুন", highlight: "খেয়াল", items: ["চারপাশের একটি শব্দ", "যার জন্য আপনি কৃতজ্ঞ"], icon: "ear", transition: "liquid" },
        { at: "যখন দরকার", layout: "cta", headline: "যখন দরকার, চলে আসবেন", highlight: "যখন দরকার", button: "সেভ করে রাখুন", icon: "bookmark", transition: "fade" },
      ],
    },
  },
  {
    id: "thank-you", kind: "social", themeId: "night-fireworks", music: "uplift", captions: "glow", energy: "max", cover: 0,
    blurb: { en: "Celebrate a milestone with your followers, and give each of them a gift box.", bn: "বড় একটি সংখ্যা উদযাপন করুন ফলোয়ারদের সঙ্গে, প্রত্যেকের জন্য থাকুক একটি উপহার।" },
    en: {
      name: "Thank you, all of you",
      script: `Ten thousand friends! Thank you. Every like, every comment and every share brought us here. And because you stayed, there is a gift for you. Pick a box. Any box. Let's see what you got! We mean it, this one is yours. See you at the next ten thousand.`,
      scenes: [
        { at: "", layout: "big-stat", headline: "friends. Thank you!", highlight: "Thank you", stat: { value: "10,000", label: "" }, icon: "users" },
        { at: "Every like", layout: "kinetic-text", headline: "Every like, every comment and every share", highlight: "like comment share", icon: "heart", transition: "flash" },
        { at: "And because", layout: "gift-box", headline: "Pick a box", highlight: "box", items: ["Your name in our next video", "A free wallpaper", "A live chat with us"], itemIcons: ["mic", "image", "message-circle"], answer: 0, icon: "gift", transition: "push" },
        { at: "We mean", layout: "hero-title", headline: "You got: {prize}", subtitle: "We mean it", highlight: "{prize}", icon: "party-popper", transition: "flash" },
        { at: "See you", layout: "cta", headline: "On to the next 10,000", highlight: "next 10,000", button: "Bring a friend", icon: "rocket", transition: "push" },
      ],
    },
    bn: {
      name: "আপনাদের ধন্যবাদ",
      script: `দশ হাজার বন্ধু! আপনাদের ধন্যবাদ। প্রতিটি লাইক, প্রতিটি কমেন্ট আর প্রতিটি শেয়ার আমাদের এখানে এনেছে। আর পাশে থাকার জন্য আছে একটি উপহার। একটি বাক্স বেছে নিন। যেকোনোটি। দেখি কী পেলেন! সত্যিই এটা আপনার। দেখা হবে পরের দশ হাজারে।`,
      scenes: [
        { at: "", layout: "big-stat", headline: "বন্ধু। আপনাদের ধন্যবাদ!", highlight: "ধন্যবাদ", stat: { value: "১০,০০০", label: "" }, icon: "users" },
        { at: "প্রতিটি লাইক", layout: "kinetic-text", headline: "প্রতিটি লাইক, প্রতিটি কমেন্ট আর প্রতিটি শেয়ার", highlight: "লাইক কমেন্ট শেয়ার", icon: "heart", transition: "flash" },
        { at: "আর পাশে", layout: "gift-box", headline: "একটি বাক্স বেছে নিন", highlight: "বাক্স", items: ["পরের ভিডিওতে আপনার নাম", "ফ্রি ওয়ালপেপার", "আমাদের সঙ্গে লাইভ আড্ডা"], itemIcons: ["mic", "image", "message-circle"], answer: 0, icon: "gift", transition: "push" },
        { at: "সত্যিই এটা", layout: "hero-title", headline: "পেয়েছেন {prize}", subtitle: "সত্যিই এটা আপনার", highlight: "{prize}", icon: "party-popper", transition: "flash" },
        { at: "দেখা হবে", layout: "cta", headline: "দেখা হবে পরের ১০,০০০-এ", highlight: "পরের", button: "বন্ধুকে নিয়ে আসুন", icon: "rocket", transition: "push" },
      ],
    },
  },
  {
    id: "party-game", kind: "social", themeId: "warp-tunnel", music: "epic", captions: "glow", energy: "max", cover: 1,
    blurb: { en: "Put the phone in the middle and spin. The game goes on for as long as you like.", bn: "ফোনটা মাঝখানে রেখে চাকা ঘোরান। যতক্ষণ খুশি চলবে খেলা।" },
    en: {
      name: "Spin and dare",
      script: `Everyone ready? Put the phone in the middle. Spin the wheel, and do what it says. Will you sing a song, dance for ten seconds, or tell a joke? The wheel has spoken! No excuses. Who is next? Spin again, or stop here? Now tell us, who was the bravest tonight?`,
      scenes: [
        { at: "", layout: "hero-title", headline: "Who dares to spin?", subtitle: "Put the phone in the middle", highlight: "dares", icon: "users" },
        { at: "Spin the", layout: "wheel", headline: "Do what it says", highlight: "it says", items: ["Sing a song", "Dance for 10 seconds", "Tell a joke", "Act like a cat", "Speak in rhyme", "Say something kind"], itemIcons: ["music", "footprints", "laugh", "cat", "mic", "heart"], answer: 1, icon: "zap", transition: "zoom-pop" },
        { at: "The wheel", layout: "hero-title", headline: "Your dare: {prize}", subtitle: "No excuses", highlight: "{prize}", icon: "zap", transition: "flash" },
        { at: "Who is", layout: "choice", headline: "Who is next?", highlight: "next", items: ["Spin again", "Stop here"], itemIcons: ["refresh-cw", "flag"], goto: ["#2", "#5"], icon: "users", transition: "zoom-pop" },
        { at: "Now tell", layout: "cta", headline: "Who was the bravest?", highlight: "bravest", button: "Tag them", icon: "crown", transition: "flash" },
      ],
    },
    bn: {
      name: "চাকা ঘোরাও, সাহস দেখাও",
      script: `সবাই তৈরি? ফোনটা রাখুন মাঝখানে। চাকা ঘোরান, আর যা বলে তাই করুন। গান গাইবেন, দশ সেকেন্ড নাচবেন, নাকি শোনাবেন কৌতুক? রায় হয়ে গেছে! কোনো অজুহাত নয়। এবার কার পালা? আবার ঘোরাবেন, নাকি আজ এখানেই শেষ? জানিয়ে দিন, আজকের সবচেয়ে সাহসী কে?`,
      scenes: [
        { at: "", layout: "hero-title", headline: "কার সাহস আছে?", subtitle: "ফোনটা রাখুন মাঝখানে", highlight: "সাহস", icon: "users" },
        { at: "চাকা ঘোরান", layout: "wheel", headline: "যা বলে তাই করুন", highlight: "তাই করুন", items: ["একটি গান", "১০ সেকেন্ড নাচ", "একটি কৌতুক", "বিড়ালের অভিনয়", "ছড়ায় কথা", "একটি সুন্দর কথা"], itemIcons: ["music", "footprints", "laugh", "cat", "mic", "heart"], answer: 1, icon: "zap", transition: "zoom-pop" },
        { at: "রায় হয়ে", layout: "hero-title", headline: "আপনার পালা: {prize}", subtitle: "কোনো অজুহাত নয়", highlight: "{prize}", icon: "zap", transition: "flash" },
        { at: "এবার কার", layout: "choice", headline: "এবার কার পালা?", highlight: "কার", items: ["আবার ঘোরাই", "এখানেই শেষ"], itemIcons: ["refresh-cw", "flag"], goto: ["#2", "#5"], icon: "users", transition: "zoom-pop" },
        { at: "জানিয়ে দিন", layout: "cta", headline: "আজকের সবচেয়ে সাহসী কে?", highlight: "সাহসী", button: "তাকে ট্যাগ করুন", icon: "crown", transition: "flash" },
      ],
    },
  },
];
