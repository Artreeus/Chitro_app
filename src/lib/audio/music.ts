import { rnd } from "../renderer/math";
import type { MusicMood, TransitionKind } from "../schema";

/**
 * Background music and sound effects made from oscillators and noise, in the browser. There is no
 * sample, no download and no licence, so nothing here can trigger a copyright claim.
 */

type Mood = Exclude<MusicMood, "none">;
interface Recipe {
  bpm: number;
  /** MIDI chords, one per bar. */
  chords: number[][];
  pad: OscillatorType;
  padCut: number;
  padGain: number;
  arp: number[] | null;
  arpWave: OscillatorType;
  arpGain: number;
  bass: number[];
  kick: number[];
  hat: number[];
  snare: number[];
  swing: number;
}

const R: Record<Mood, Recipe> = {
  calm: { bpm: 72, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], pad: "sine", padCut: 1400, padGain: 0.12, arp: [0, 2, 1, 3], arpWave: "sine", arpGain: 0.055, bass: [0], kick: [], hat: [], snare: [], swing: 0 },
  uplift: { bpm: 112, chords: [[48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], pad: "triangle", padCut: 2200, padGain: 0.075, arp: [0, 1, 2, 3, 2, 1, 2, 3], arpWave: "triangle", arpGain: 0.075, bass: [0, 4, 6], kick: [0, 2, 4, 6], hat: [1, 3, 5, 7], snare: [2, 6], swing: 0 },
  focus: { bpm: 96, chords: [[50, 57, 60, 65], [50, 57, 60, 64], [46, 53, 58, 62], [48, 55, 60, 64]], pad: "sine", padCut: 1200, padGain: 0.1, arp: [0, 2, 3, 2, 1, 2, 3, 1], arpWave: "sine", arpGain: 0.06, bass: [0, 3], kick: [0, 4], hat: [2, 6], snare: [], swing: 0 },
  epic: { bpm: 84, chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]], pad: "sawtooth", padCut: 900, padGain: 0.06, arp: [0, 0, 1, 0, 2, 0, 1, 0], arpWave: "sawtooth", arpGain: 0.03, bass: [0, 2, 4, 6], kick: [0, 3, 4], hat: [], snare: [6], swing: 0 },
  lofi: { bpm: 78, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], pad: "triangle", padCut: 950, padGain: 0.1, arp: [3, 2, 0, 2], arpWave: "triangle", arpGain: 0.05, bass: [0, 5], kick: [0, 5], hat: [0, 1, 2, 3, 4, 5, 6, 7], snare: [2, 6], swing: 0.16 },
  playful: { bpm: 124, chords: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], pad: "sine", padCut: 1800, padGain: 0.05, arp: [0, 2, 1, 2, 3, 2, 1, 0], arpWave: "square", arpGain: 0.028, bass: [0, 2, 4, 6], kick: [0, 4], hat: [2, 6], snare: [2, 6], swing: 0.08 },
};

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function noise(ctx: BaseAudioContext, sec: number, seed: number): AudioBuffer {
  const b = ctx.createBuffer(1, Math.ceil(sec * ctx.sampleRate), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = rnd(seed, i) * 2 - 1;
  return b;
}

function tone(ctx: BaseAudioContext, out: AudioNode, wave: OscillatorType, freq: number, t: number, attack: number, hold: number, release: number, gain: number, detune = 0): void {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = wave;
  o.frequency.value = freq;
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + attack + hold + release + 0.05);
}

const loops = new Map<Mood, Promise<AudioBuffer>>();

/** An 8-bar loop. It is rendered twice through so that reverb tails wrap over the seam. */
export function musicLoop(mood: Mood): Promise<AudioBuffer> {
  const hit = loops.get(mood);
  if (hit) return hit;
  const job = (async () => {
    const r = R[mood];
    const beat = 60 / r.bpm;
    const bar = beat * 4;
    const len = bar * 8;
    const rate = 48000;
    const ctx = new OfflineAudioContext(2, Math.ceil(len * 2 * rate), rate);
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    const echo = ctx.createDelay(1);
    echo.delayTime.value = beat * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    echo.connect(fb).connect(echo);
    echo.connect(wet).connect(master);
    const pads = ctx.createBiquadFilter();
    pads.type = "lowpass";
    pads.frequency.value = r.padCut;
    pads.connect(master);
    const arps = ctx.createBiquadFilter();
    arps.type = "lowpass";
    arps.frequency.value = 3200;
    arps.connect(master);
    arps.connect(echo);
    const nz = noise(ctx, 0.4, 901);

    for (let b = 0; b < 16; b++) {
      const t0 = b * bar;
      const chord = r.chords[b % r.chords.length];
      const second = b % 8 >= 4;
      chord.forEach((n, i) => {
        tone(ctx, pads, r.pad, hz(n + 12 * (n < 50 ? 1 : 0)), t0, bar * 0.22, bar * 0.6, bar * 0.4, r.padGain, i % 2 ? 6 : -6);
      });
      const eighth = beat / 2;
      const sw = (i: number) => (i % 2 ? r.swing * eighth : 0);
      r.bass.forEach((s) => tone(ctx, master, "sine", hz(chord[0] - (chord[0] > 50 ? 24 : 12)), t0 + s * eighth + sw(s), 0.012, eighth * 0.8, 0.22, 0.17));
      if (r.arp) {
        const n = r.arp.length <= 4 ? 4 : 8;
        for (let i = 0; i < n; i++) {
          const at = t0 + (i * bar) / n + (n === 8 ? sw(i) : 0);
          const note = chord[r.arp[i % r.arp.length]] + 12 + (second && i % 4 === 3 ? 12 : 0);
          tone(ctx, arps, r.arpWave, hz(note), at, 0.006, 0.03, 0.5, r.arpGain * (0.75 + rnd(902, b * 8 + i) * 0.4));
        }
      }
      r.kick.forEach((s) => {
        const at = t0 + s * eighth;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.setValueAtTime(130, at);
        o.frequency.exponentialRampToValueAtTime(44, at + 0.12);
        g.gain.setValueAtTime(0.36, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
        o.connect(g).connect(master);
        o.start(at);
        o.stop(at + 0.3);
      });
      const hit = (at: number, type: BiquadFilterType, f: number, gain: number, dur: number) => {
        const s = ctx.createBufferSource();
        s.buffer = nz;
        const q = ctx.createBiquadFilter();
        q.type = type;
        q.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(gain, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        s.connect(q).connect(g).connect(master);
        s.start(at);
        s.stop(at + dur + 0.02);
      };
      r.hat.forEach((s) => hit(t0 + s * eighth + sw(s), "highpass", 7800, 0.035, 0.05));
      r.snare.forEach((s) => hit(t0 + s * eighth, "bandpass", 1900, mood === "lofi" ? 0.09 : 0.11, 0.15));
    }
    const full = await ctx.startRendering();
    const n = Math.floor(len * rate);
    const loop = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: rate });
    for (let c = 0; c < 2; c++) loop.copyToChannel(full.getChannelData(c).subarray(n, n * 2), c);
    return loop;
  })();
  loops.set(mood, job);
  job.catch(() => loops.delete(mood));
  return job;
}

/** A short sound for a scene change, matched to how the picture moves. */
export function scheduleSfx(ctx: BaseAudioContext, out: AudioNode, kind: TransitionKind, at: number, index: number): void {
  const t = Math.max(0, at);
  const sweep = (from: number, to: number, dur: number, gain: number) => {
    const s = ctx.createBufferSource();
    s.buffer = noise(ctx, dur + 0.1, 910 + (index % 5));
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.45);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t);
    s.stop(t + dur + 0.05);
  };
  switch (kind) {
    case "slide-up":
      return sweep(380, 2400, 0.42, 0.5);
    case "slide-left":
    case "wipe":
      return sweep(2600, 420, 0.5, 0.5);
    case "iris":
      return sweep(240, 3200, 0.62, 0.4);
    case "zoom-pop": {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(300, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.08);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.4, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.2);
      return;
    }
    case "push":
      return sweep(420, 1900, 0.38, 0.5);
    case "whip":
      sweep(500, 4200, 0.16, 0.4);
      return sweep(4200, 380, 0.34, 0.6);
    case "panels":
      sweep(300, 1500, 0.3, 0.42);
      for (let i = 0; i < 5; i++) tone(ctx, out, "triangle", hz(60 + i * 5), t + i * 0.045, 0.004, 0.02, 0.12, 0.1);
      return;
    case "liquid":
      for (let i = 0; i < 4; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const at0 = t + i * 0.09;
        o.frequency.setValueAtTime(190 + i * 70, at0);
        o.frequency.exponentialRampToValueAtTime(460 + i * 130, at0 + 0.13);
        g.gain.setValueAtTime(0.0001, at0);
        g.gain.linearRampToValueAtTime(0.2, at0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, at0 + 0.17);
        o.connect(g).connect(out);
        o.start(at0);
        o.stop(at0 + 0.2);
      }
      return sweep(260, 900, 0.5, 0.26);
    case "split":
      tone(ctx, out, "sine", 72, t, 0.005, 0.05, 0.32, 0.5);
      return sweep(900, 2600, 0.36, 0.36);
    case "tiles":
      for (let i = 0; i < 8; i++) tone(ctx, out, "sine", hz(72 + ((i * 5) % 12)), t + i * 0.042, 0.003, 0.01, 0.07, 0.09);
      return;
    case "glitch":
      for (let i = 0; i < 5; i++) tone(ctx, out, "square", [180, 940, 310, 1500, 120][(i + index) % 5], t + i * 0.055, 0.002, 0.018, 0.02, 0.07);
      return sweep(3000, 1500, 0.22, 0.24);
    case "flash":
      sweep(5200, 2600, 0.06, 0.6);
      return tone(ctx, out, "sine", 58, t + 0.02, 0.004, 0.06, 0.5, 0.45);
    case "cut":
      return sweep(1800, 1200, 0.07, 0.4);
    default:
      tone(ctx, out, "sine", hz(76 + (index % 3) * 3), t, 0.01, 0.02, 0.5, 0.1);
      tone(ctx, out, "sine", hz(83 + (index % 3) * 3), t + 0.07, 0.01, 0.02, 0.5, 0.07);
  }
}
