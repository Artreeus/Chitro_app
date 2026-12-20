/** Chooses an icon from the words themselves, in English or Bangla, so no AI is needed for it. */
const ICONS: [RegExp, string][] = [
  [/money|income|price|cost|salary|save|টাকা|আয়|দাম|খরচ|বেতন|সঞ্চয়/i, "banknote"],
  [/time|minute|hour|clock|সময়|মিনিট|ঘণ্টা|ঘন্টা/i, "clock"],
  [/idea|think|tip|trick|আইডিয়া|ভাবনা|কৌশল|বুদ্ধি/i, "lightbulb"],
  [/health|doctor|body|sleep|স্বাস্থ্য|ডাক্তার|শরীর|ঘুম/i, "heart-pulse"],
  [/learn|study|school|student|exam|শেখ|পড়া|স্কুল|ছাত্র|পরীক্ষা/i, "graduation-cap"],
  [/book|read|story|বই|গল্প/i, "book-open"],
  [/phone|app|mobile|ফোন|অ্যাপ|মোবাইল/i, "smartphone"],
  [/computer|code|software|AI\b|কম্পিউটার|কোড|সফটওয়্যার|এআই/i, "cpu"],
  [/business|sell|market|customer|ব্যবসা|বিক্রি|বাজার|কাস্টমার/i, "store"],
  [/grow|increase|rise|বাড়|উন্নতি/i, "trending-up"],
  [/danger|warning|avoid|mistake|সাবধান|ভুল|বিপদ/i, "triangle-alert"],
  [/love|heart|family|ভালোবাসা|মা |পরিবার/i, "heart"],
  [/world|country|earth|বিশ্ব|দেশ|পৃথিবী/i, "globe"],
  [/food|eat|cook|খাবার|খাওয়া|রান্না/i, "utensils"],
  [/travel|trip|ভ্রমণ|ঘুরতে/i, "plane"],
  [/language|word|ভাষা|শব্দ/i, "languages"],
  [/fast|quick|speed|দ্রুত|তাড়াতাড়ি/i, "zap"],
  [/safe|secure|private|trust|নিরাপদ|গোপন|বিশ্বাস/i, "shield-check"],
  [/free|gift|offer|discount|ফ্রি|উপহার|অফার|ছাড়/i, "gift"],
  [/deliver|ship|ডেলিভারি|পৌঁছ/i, "truck"],
  [/call|support|help|ask|কল |সাহায্য|সহায়তা/i, "headphones"],
  [/water|drink|পানি|জল/i, "glass-water"],
  [/walk|run |exercise|হাঁট|দৌড়|ব্যায়াম/i, "footprints"],
  [/music|song|sound|গান|সুর/i, "music"],
  [/photo|picture|camera|ছবি|ক্যামেরা/i, "camera"],
  [/team|people|together|দল|মানুষ|একসঙ্গে/i, "users"],
  [/date|day|week|calendar|তারিখ|দিন|সপ্তাহ/i, "calendar"],
  [/place|location|venue|address|জায়গা|ঠিকানা|স্থান/i, "map-pin"],
  [/write|note|লেখ|লিখ|নোট/i, "pencil"],
  [/list|plan|তালিকা|পরিকল্পনা/i, "list-checks"],
  [/win|success|goal|সফল|জয়|লক্ষ্য/i, "trophy"],
];

const SPARE = ["sparkles", "zap", "target", "star", "rocket", "circle-check"];

export const pickIcon = (text: string, spare = "sparkles") => ICONS.find(([re]) => re.test(text))?.[1] ?? spare;

/** The icon of one list item: the chosen one, or one that suits its words. Neighbours never share a spare. */
export const itemIcon = (icons: string[], items: string[], i: number) => icons[i] || pickIcon(items[i] ?? "", SPARE[i % SPARE.length]);
