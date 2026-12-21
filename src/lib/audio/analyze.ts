import { ENVELOPE_RATE } from "../schema";
import type { SpeechSpan } from "./align";

export const WHISPER_RATE = 16000;

/** Decodes any audio file the browser understands, at 48 kHz. Needs no click from the user. */
export async function decodeAudio(blob: Blob): Promise<AudioBuffer> {
  const data = await blob.arrayBuffer();
  try {
    return await new OfflineAudioContext(1, 1, 48000).decodeAudioData(data);
  } catch {
    throw new Error("This audio file could not be read. Try MP3, WAV or M4A.");
  }
}

export async function toMono16k(buffer: AudioBuffer): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, Math.max(1, Math.ceil(buffer.duration * WHISPER_RATE)), WHISPER_RATE);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start();
  return (await ctx.startRendering()).getChannelData(0);
}

export function rmsFrames(data: Float32Array, rate: number, frame: number): Float32Array {
  const n = Math.max(1, Math.floor(rate * frame));
  const out = new Float32Array(Math.ceil(data.length / n));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    const end = Math.min(data.length, (i + 1) * n);
    for (let k = i * n; k < end; k++) s += data[k] * data[k];
    out[i] = Math.sqrt(s / Math.max(1, end - i * n));
  }
  return out;
}

const quantile = (v: Float32Array, q: number) => {
  const s = Float32Array.from(v).sort();
  return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0;
};

/** Voice loudness over time, 0 to 1. Saved with the project for the voice wave and music ducking. */
export function envelopeOf(mono: Float32Array, rate = WHISPER_RATE): number[] {
  const f = rmsFrames(mono, rate, 1 / ENVELOPE_RATE);
  const top = quantile(f, 0.97) || 1;
  return Array.from(f, (v) => Math.round(Math.min(1, Math.pow(v / top, 0.7)) * 100) / 100);
}

/** Finds where someone is speaking. The threshold adapts to the noise in the recording. */
export function detectSpeech(mono: Float32Array, rate = WHISPER_RATE): SpeechSpan[] {
  const step = 0.02;
  const f = rmsFrames(mono, rate, step);
  const loud = quantile(f, 0.95);
  if (loud < 0.0008) return [];
  const floor = quantile(f, 0.1);
  const gate = Math.min(loud * 0.5, Math.max(floor * 2.4, loud * 0.09));
  const spans: SpeechSpan[] = [];
  for (let i = 0; i < f.length; i++) {
    if (f[i] < gate) continue;
    const start = i * step;
    const last = spans[spans.length - 1];
    if (last && start - last.end < 0.16) last.end = start + step;
    else spans.push({ start, end: start + step });
  }
  return spans.filter((s) => s.end - s.start >= 0.06).map((s) => ({ start: Math.max(0, s.start - 0.03), end: s.end + 0.05 }));
}

export interface Chunk {
  start: number;
  end: number;
  speech: boolean;
}

/** Cuts long audio into pieces of at most `max` seconds, always at the quietest moment nearby. */
export function planChunks(mono: Float32Array, speech: SpeechSpan[], rate = WHISPER_RATE, max = 28, min = 17): Chunk[] {
  const total = mono.length / rate;
  const step = 0.05;
  const f = rmsFrames(mono, rate, step);
  const out: Chunk[] = [];
  let start = 0;
  while (total - start > 0.05) {
    let end = total;
    if (total - start > max) {
      const a = Math.floor((start + min) / step);
      const b = Math.min(f.length - 2, Math.floor((start + max) / step));
      let best = b;
      let low = Infinity;
      for (let i = a; i <= b; i++) {
        const v = f[i - 1] + f[i] * 2 + f[i + 1];
        if (v < low) {
          low = v;
          best = i;
        }
      }
      end = (best + 0.5) * step;
    }
    out.push({ start, end, speech: speech.some((s) => s.end > start && s.start < end) });
    start = end;
  }
  return out;
}

export function encodeWav(mono: Float32Array, rate = WHISPER_RATE): Blob {
  const buf = new ArrayBuffer(44 + mono.length * 2);
  const v = new DataView(buf);
  const s = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, "RIFF");
  v.setUint32(4, 36 + mono.length * 2, true);
  s(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  s(36, "data");
  v.setUint32(40, mono.length * 2, true);
  for (let i = 0; i < mono.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, mono[i])) * 32767, true);
  return new Blob([buf], { type: "audio/wav" });
}
