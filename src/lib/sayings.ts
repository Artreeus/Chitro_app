import type { Lang } from "./words";

/** What Chitro types by itself into an empty line. */
export const SAYINGS: Record<Lang, string[]> = {
  en: ["Rain makes everything slower.", "Our little shop turns five today!", "Why do cats love boxes?", "Tea first. Then the world."],
  bn: ["বৃষ্টি নামলে সব ধীর হয়ে যায়।", "আজ আমাদের দোকানের পাঁচ বছর!", "বিড়াল কেন বাক্স ভালোবাসে?", "আগে চা। তারপর দুনিয়া।"],
};

/** Whole little scripts, for those who want to see how it works before writing their own. */
export const IDEAS: Record<Lang, { name: string; text: string }[]> = {
  en: [
    { name: "A shop offer", text: "Our shop turns five today! Everything is 20% off until Friday. Come in for tea, bring a friend, and take home a free gift." },
    { name: "A quick tip", text: "Can't focus? Try this. Put your phone in another room. Work for 25 minutes. Then rest for five. Repeat it four times and see how much you finish." },
    { name: "An invitation", text: "You are invited! Our Tara is turning seven. Saturday at four o'clock, in our garden. Bring your loudest laugh." },
  ],
  bn: [
    { name: "দোকানের অফার", text: "আজ আমাদের দোকানের পাঁচ বছর! শুক্রবার পর্যন্ত সবকিছুতে ২০% ছাড়। চা খেতে আসুন, সঙ্গে বন্ধুকে আনুন, আর একটি উপহার নিয়ে যান।" },
    { name: "ছোট্ট পরামর্শ", text: "মনোযোগ বসছে না? এটা করে দেখুন। ফোনটা অন্য ঘরে রাখুন। ২৫ মিনিট কাজ করুন। তারপর ৫ মিনিট বিশ্রাম। চারবার করলেই বুঝবেন কতটা কাজ এগোল।" },
    { name: "দাওয়াত", text: "আপনাকে দাওয়াত! আমাদের তারার সপ্তম জন্মদিন। শনিবার বিকেল চারটায়, আমাদের বাগানে। সঙ্গে আনুন একগাল হাসি।" },
  ],
};
