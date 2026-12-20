import { toBnDigits } from "./format";

export type Lang = "en" | "bn";
/** The two helpers of `useLang`, for pages that are written out on the server in one language. */
export const words = (lang: Lang) => ({ lang, L: (en: string, bn: string) => (lang === "bn" ? bn : en), N: (n: number | string) => (lang === "bn" ? toBnDigits(n) : String(n)) });
