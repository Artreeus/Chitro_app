import { ENVELOPE_RATE, type VideoProject } from "../schema";
import { getAudio } from "../storage/db";
import { decodeAudio } from "./analyze";
import { musicLoop, scheduleSfx } from "./music";

export const MIX_RATE = 48000;

const voices = new Map<string, Promise<AudioBuffer | null>>();
/** The decoded recording for a project. Kept in memory while the studio is open. */
export function loadVoice(audioId: string | null): Promise<AudioBuffer | null> {
  if (!audioId) return Promise.resolve(null);
  let v = voices.get(audioId);
  if (!v) {
    v = getAudio(audioId).then((row) => (row ? decodeAudio(row.blob) : null));
    voices.set(audioId, v);
    v.catch(() => voices.delete(audioId));
    if (voices.size > 3) voices.delete(voices.keys().next().value as string);
  }
  return v;
}

/** Everything that changes how a project sounds. Same key, same audio. */
export const mixKey = (p: VideoProject) => JSON.stringify([p.audioId, p.duration, p.mix, p.scenes.map((s) => [s.start, s.transition])]);

function level(buffer: AudioBuffer): number {
  const d = buffer.getChannelData(0);
  let sum = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 24) {
    const v = d[i] * d[i];
    if (v < 0.00002) continue;
    sum += v;
    n++;
  }
  return n ? Math.sqrt(sum / n) : 0;
}

/**
 * Renders voice, music and effects into one stereo track. The preview plays this exact buffer and
 * the exporter encodes it, so the finished file sounds like the preview.
 */
export async function buildMix(p: VideoProject): Promise<AudioBuffer> {
  const duration = Math.max(0.1, p.duration);
  const [voice, music] = await Promise.all([loadVoice(p.audioId), p.mix.music === "none" ? null : musicLoop(p.mix.music)]);
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * MIX_RATE), MIX_RATE);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 2;
  limiter.ratio.value = 16;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  limiter.connect(ctx.destination);

  if (voice) {
    const src = ctx.createBufferSource();
    src.buffer = voice;
    const g = ctx.createGain();
    g.gain.value = p.mix.voiceVolume;
    if (p.mix.polish) {
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 80;
      const air = ctx.createBiquadFilter();
      air.type = "peaking";
      air.frequency.value = 3400;
      air.gain.value = 2;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.ratio.value = 2.6;
      comp.attack.value = 0.008;
      comp.release.value = 0.16;
      const pre = ctx.createGain();
      const rms = level(voice);
      pre.gain.value = rms > 0 ? Math.min(6, Math.max(0.4, 0.13 / rms)) : 1;
      src.connect(hp).connect(air).connect(pre).connect(comp).connect(g);
    } else src.connect(g);
    g.connect(limiter);
    src.start();
  }

  if (music) {
    const src = ctx.createBufferSource();
    src.buffer = music;
    src.loop = true;
    const fade = ctx.createGain();
    const out = Math.min(1.8, duration * 0.25);
    fade.gain.setValueAtTime(0, 0);
    fade.gain.linearRampToValueAtTime(1, Math.min(0.5, duration * 0.1));
    fade.gain.setValueAtTime(1, Math.max(0.5, duration - out));
    fade.gain.linearRampToValueAtTime(0, duration);
    const duck = ctx.createGain();
    const base = p.mix.musicVolume * 1.7;
    if (voice && p.mix.ducking && p.envelope.length > 4) {
      // Music dips under speech and swells back in the pauses.
      const curve = new Float32Array(p.envelope.length);
      let v = 0;
      for (let i = 0; i < curve.length; i++) {
        const ahead = Math.max(p.envelope[i] ?? 0, p.envelope[i + 1] ?? 0, p.envelope[i + 2] ?? 0);
        const want = ahead > 0.14 ? 1 : 0;
        v += (want - v) * (want > v ? 0.5 : 0.07);
        curve[i] = base * (1 - 0.68 * v);
      }
      duck.gain.setValueCurveAtTime(curve, 0, Math.min(duration, curve.length / ENVELOPE_RATE));
    } else duck.gain.value = base;
    src.connect(duck).connect(fade).connect(limiter);
    src.start();
  }

  if (p.mix.sfx && p.mix.sfxVolume > 0) {
    const g = ctx.createGain();
    g.gain.value = p.mix.sfxVolume * 0.55;
    g.connect(limiter);
    p.scenes.forEach((s, i) => {
      if (i) scheduleSfx(ctx, g, s.transition, s.start - 0.04, i);
    });
  }
  return ctx.startRendering();
}
