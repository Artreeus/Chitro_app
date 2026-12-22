import { toBnDigits } from "../format";

export type CfErrorKind = "no-key" | "auth" | "quota" | "budget" | "busy" | "model" | "timeout" | "network" | "blocked" | "slow" | "bad";

export class CfError extends Error {
  constructor(
    public kind: CfErrorKind,
    message: string,
    /** Seconds until it is worth trying again, when the server said so. */
    public wait = 0,
  ) {
    super(message);
    this.name = "CfError";
  }
}

/** Bangla for the plain errors thrown elsewhere in the app. */
const BANGLA: Record<string, string> = {
  "This recording is too short.": "রেকর্ডিংটি খুব ছোট।",
  "Recordings can be up to 20 minutes long.": "রেকর্ডিং সর্বোচ্চ ২০ মিনিটের হতে পারে।",
  "No valid JSON was found in this reply.": "এই উত্তরে ঠিকঠাক JSON পাওয়া যায়নি।",
  "This audio file could not be read. Try MP3, WAV or M4A.": "এই অডিও ফাইলটি পড়া যায়নি। MP3, WAV বা M4A দিয়ে চেষ্টা করুন।",
  "The recording for this project is missing. Add it again in step 1.": "এই প্রজেক্টের রেকর্ডিংটি পাওয়া যাচ্ছে না। ধাপ ১-এ আবার যোগ করুন।",
  "No speech was found in this recording.": "এই রেকর্ডিংয়ে কোনো কথা পাওয়া যায়নি।",
  "This picture could not be opened. Try JPG, PNG or WebP.": "এই ছবিটি খোলা যায়নি। JPG, PNG বা WebP দিয়ে চেষ্টা করুন।",
  'The JSON has no "scenes" list.': 'এই JSON-এ "scenes" তালিকা নেই।',
  "None of the scenes in this JSON could be used.": "এই JSON-এর কোনো দৃশ্য ব্যবহার করা যায়নি।",
  "No scenes were made. Try again.": "কোনো দৃশ্য তৈরি হয়নি। আবার চেষ্টা করুন।",
  "This file is not a Chitro backup.": "এটি চিত্রের ব্যাকআপ ফাইল নয়।",
  "The model sent an empty caption. Try again.": "মডেল খালি ক্যাপশন পাঠিয়েছে। আবার চেষ্টা করুন।",
  "This browser cannot make videos. Use a current version of Chrome, Edge, Firefox or Safari.": "এই ব্রাউজারে ভিডিও বানানো যায় না। Chrome, Edge, Firefox বা Safari-র নতুন ভার্সন ব্যবহার করুন।",
};

/** What went wrong and what to do about it, in both languages. */
export function explain(e: unknown): { en: string; bn: string } {
  if (e instanceof CfError) {
    switch (e.kind) {
      case "no-key":
        return { en: "No Cloudflare key yet. Add one in Settings, or use AI Chat Mode, which needs no key.", bn: "এখনও Cloudflare কী যোগ করা হয়নি। সেটিংসে কী দিন, অথবা কী ছাড়াই AI চ্যাট মোড ব্যবহার করুন।" };
      case "auth":
        return { en: "Cloudflare rejected this key. Check in Settings that the token has Workers AI Read and Edit, and that the Account ID matches.", bn: "Cloudflare এই কী গ্রহণ করেনি। সেটিংসে দেখুন টোকেনে Workers AI Read ও Edit অনুমতি আছে কি না এবং Account ID মিলছে কি না।" };
      case "quota":
        return { en: "Today's free 10,000 Neurons are used up. They come back at 00:00 UTC. Until then, use AI Chat Mode or the offline storyboard.", bn: "আজকের ফ্রি ১০,০০০ নিউরন শেষ। ভোর ৬টায় (বাংলাদেশ সময়) আবার পাবেন। ততক্ষণ AI চ্যাট মোড বা অফলাইন স্টোরিবোর্ড ব্যবহার করুন।" };
      case "budget":
        return { en: "Stopped before sending: this step could go past today's free allowance. Use AI Chat Mode or the offline storyboard, or wait for the reset.", bn: "পাঠানোর আগেই থামানো হয়েছে: এতে আজকের ফ্রি সীমা পেরিয়ে যেতে পারে। AI চ্যাট মোড বা অফলাইন স্টোরিবোর্ড ব্যবহার করুন, অথবা রিসেটের অপেক্ষা করুন।" };
      case "busy":
        return { en: "Cloudflare is busy right now. Wait a minute and try again.", bn: "Cloudflare এখন ব্যস্ত। এক মিনিট পর আবার চেষ্টা করুন।" };
      case "slow": {
        const min = Math.ceil(e.wait / 60);
        return e.wait > 90
          ? { en: `Too many requests from this network. Try again in ${min} minutes.`, bn: `এই নেটওয়ার্ক থেকে অনেক বেশি অনুরোধ এসেছে। ${toBnDigits(min)} মিনিট পরে আবার চেষ্টা করুন।` }
          : { en: "Too many requests at once. Wait a minute and try again.", bn: "একসঙ্গে অনেক বেশি অনুরোধ হয়েছে। এক মিনিট পরে আবার চেষ্টা করুন।" };
      }
      case "model":
        return { en: "This model is not available on Cloudflare any more. Pick another one in Settings.", bn: "এই মডেলটি Cloudflare-এ আর নেই। সেটিংসে অন্য মডেল বেছে নিন।" };
      case "timeout":
        return { en: "Cloudflare took too long to answer. Try again.", bn: "Cloudflare উত্তর দিতে বেশি সময় নিয়েছে। আবার চেষ্টা করুন।" };
      case "network":
        return { en: "Could not reach Cloudflare. Check your internet connection.", bn: "Cloudflare-এ সংযোগ হয়নি। ইন্টারনেট সংযোগ দেখুন।" };
    }
  }
  const m = e instanceof Error ? e.message : String(e);
  return { en: m, bn: BANGLA[m] ?? m };
}
