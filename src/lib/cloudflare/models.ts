/**
 * Cloudflare Workers AI models used by the studio, with prices in Neurons from
 * developers.cloudflare.com/workers-ai/platform/pricing (checked 24 December 2026).
 * Every model here is on the free plan.
 */
export const DAILY_FREE_NEURONS = 10_000;

export interface LlmModel {
  id: string;
  label: string;
  note: { en: string; bn: string };
  /** Neurons per million tokens. */
  input: number;
  output: number;
  /** How the model is told to answer in JSON. "schema" is Cloudflare JSON Mode, "openai" is chat-completions style. */
  json: "schema" | "openai" | "none";
}

export const LLM_MODELS: LlmModel[] = [
  { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", label: "Llama 3.3 70B", note: { en: "Best storyboards", bn: "সবচেয়ে ভালো স্টোরিবোর্ড" }, input: 26668, output: 204805, json: "schema" },
  { id: "@cf/google/gemma-4-26b-a4b-it", label: "Gemma 4 26B", note: { en: "About 7 times cheaper", bn: "প্রায় ৭ গুণ সাশ্রয়ী" }, input: 9091, output: 27273, json: "openai" },
  { id: "@cf/meta/llama-3.1-8b-instruct-fp8", label: "Llama 3.1 8B", note: { en: "Light and quick", bn: "হালকা ও দ্রুত" }, input: 13778, output: 26128, json: "none" },
  { id: "@cf/meta/llama-3.1-8b-instruct-fp8-fast", label: "Llama 3.1 8B Fast", note: { en: "Quickest, simplest results", bn: "সবচেয়ে দ্রুত, ফল সাধারণ" }, input: 4119, output: 34868, json: "none" },
];
export const DEFAULT_LLM = LLM_MODELS[0].id;

export const WHISPER = {
  turbo: { id: "@cf/openai/whisper-large-v3-turbo", label: "Whisper Large v3 Turbo", perMinute: 46.63 },
  base: { id: "@cf/openai/whisper", label: "Whisper", perMinute: 41.14 },
} as const;
export type WhisperKey = keyof typeof WHISPER;

export const IMAGE = { id: "@cf/black-forest-labs/flux-1-schnell", label: "FLUX.1 schnell", perTile: 4.8, perStep: 9.6 } as const;

/* ------------------------------------------------------------- estimates */

/** Llama's tokenizer spends about one token per Bangla letter, against one per four in English. */
export function estimateTokens(text: string): number {
  const bn = text.match(/[\u0980-\u09FF]/g)?.length ?? 0;
  return Math.ceil(bn * 1.1 + (text.length - bn) / 3.8);
}
export const llmNeurons = (modelId: string, tokensIn: number, tokensOut: number): number => {
  const m = LLM_MODELS.find((x) => x.id === modelId) ?? LLM_MODELS[0];
  return (tokensIn * m.input + tokensOut * m.output) / 1_000_000;
};
export const whisperNeurons = (key: WhisperKey, seconds: number) => (seconds / 60) * WHISPER[key].perMinute;
/** A 1024 × 1024 picture is four 512-pixel tiles. */
export const imageNeurons = (steps: number, tiles = 4) => tiles * IMAGE.perTile + steps * IMAGE.perStep;
