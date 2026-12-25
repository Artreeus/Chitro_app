import { CUT, DROPS, ENTER, FLIPS, LENGTH, PICK, SIGNS, SPOKEN, TICKS, COPY, typing, type Lang } from "./film";

/**
 * The music of the film, made from nothing: a plucked string in the manner of a dotara, a small
 * pair of hand drums, a bass and a kick. Everything in the picture that lands has its own note.
 * D major pentatonic, 120 beats a minute.
 */
const RATE = 48_000;
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

export async function score(lang: Lang): Promise<AudioBuffer> {
  const ac = new OfflineAudioContext(2, LENGTH * RATE, RATE);
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  const master = ac.createDynamicsCompressor();
  master.threshold.value = -14;
  master.ratio.value = 3;
  master.attack.value = 0.004;
  master.release.value = 0.16;
  const out = ac.createGain();
  out.gain.value = 0.86;
  master.connect(out).connect(ac.destination);

  // A small wooden room.
  const room = ac.createConvolver();
  const ir = ac.createBuffer(2, RATE * 1.5, RATE);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = rand() * Math.exp((-5.2 * i) / d.length) * (i < 300 ? i / 300 : 1);
  }
  room.buffer = ir;
  const wet = ac.createGain();
  wet.gain.value = 0.17;
  room.connect(wet).connect(master);

  const bus = (gain: number, send = 0, pan = 0) => {
    const g = ac.createGain();
    g.gain.value = gain;
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(master);
    if (send) {
      const s = ac.createGain();
      s.gain.value = send;
      p.connect(s).connect(room);
    }
    return g;
  };
  const string = bus(0.62, 0.8, -0.12);
  const string2 = bus(0.4, 1, 0.3);
  const low = bus(0.6);
  const drum = bus(0.62, 0.35, 0.08);
  const kickBus = bus(0.72);
  const airBus = bus(0.24, 0.3, 0.2);
  const keyBus = bus(0.5, 0.4);

  const noise = ac.createBuffer(1, RATE, RATE);
  noise.getChannelData(0).forEach((_, i, d) => (d[i] = rand()));

  /** A string: a burst of noise that goes round and round and gets softer (Karplus and Strong). */
  const strings = new Map<number, AudioBuffer>();
  const pluck = (at: number, note: number, power = 1, to: AudioNode = string) => {
    let b = strings.get(note);
    if (!b) {
      b = ac.createBuffer(1, RATE * 1.8, RATE);
      const d = b.getChannelData(0);
      const n = RATE / midi(note);
      const len = Math.floor(n);
      const ring = Float32Array.from({ length: len + 1 }, () => rand());
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        const a = ring[i % len];
        const v = (a + ring[(i + 1) % len]) / 2;
        last = v * 0.9965;
        ring[i % len] = last;
        d[i] = a * Math.min(1, i / 40);
      }
      strings.set(note, b);
    }
    const s = ac.createBufferSource();
    s.buffer = b;
    // The length of the loop is a whole number of samples, so the pitch is corrected here.
    s.playbackRate.value = midi(note) / (RATE / Math.floor(RATE / midi(note)));
    const tone = ac.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 1500 + 3600 * power;
    const g = ac.createGain();
    g.gain.value = 0.5 * power;
    s.connect(tone).connect(g).connect(to);
    s.start(at);
  };
  const hit = (at: number, from: number, to: number, fall: number, len: number, power: number, dest: AudioNode, shape: OscillatorType = "sine") => {
    const o = ac.createOscillator();
    o.type = shape;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + fall);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(power, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(dest);
    o.start(at);
    o.stop(at + len + 0.02);
  };
  const hiss = (at: number, len: number, freq: number, q: number, power: number, dest: AudioNode, kind: BiquadFilterType = "bandpass") => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    const flt = ac.createBiquadFilter();
    flt.type = kind;
    flt.frequency.value = freq;
    flt.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(power, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(flt).connect(g).connect(dest);
    s.start(at, Math.abs(rand()) * 0.6);
    s.stop(at + len + 0.02);
    return flt;
  };
  const kick = (at: number, p = 1) => {
    hit(at, 128, 46, 0.075, 0.3, 0.85 * p, kickBus);
    hiss(at, 0.012, 2400, 0.7, 0.18 * p, kickBus);
  };
  /** The high drum rings, the low one is pushed with the wrist so its note bends upwards. */
  const na = (at: number, p = 1) => {
    hit(at, 392, 388, 0.05, 0.16, 0.3 * p, drum);
    hit(at, 786, 780, 0.05, 0.09, 0.17 * p, drum);
    hiss(at, 0.018, 3400, 1.1, 0.3 * p, drum);
  };
  const ge = (at: number, p = 1) => {
    hit(at, 92, 138, 0.14, 0.26, 0.5 * p, drum);
    hiss(at, 0.02, 700, 0.9, 0.16 * p, drum);
  };
  const shake = (at: number, p = 1) => hiss(at, 0.045, 8200, 0.8, 0.4 * p, airBus, "highpass");
  const bass = (at: number, note: number, len = 0.42, p = 1) => {
    hit(at, midi(note), midi(note), 0.01, len, 0.5 * p, low, "triangle");
    hit(at, midi(note), midi(note), 0.01, len * 1.1, 0.42 * p, low);
  };
  const bell = (at: number, note: number, p = 1) => {
    const c = ac.createOscillator();
    const m = ac.createOscillator();
    const mg = ac.createGain();
    const g = ac.createGain();
    c.frequency.value = midi(note);
    m.frequency.value = midi(note) * 3.5;
    mg.gain.setValueAtTime(midi(note) * 1.6, at);
    mg.gain.exponentialRampToValueAtTime(1, at + 0.5);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.2 * p, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.3);
    m.connect(mg).connect(c.frequency);
    c.connect(g).connect(string2);
    c.start(at);
    m.start(at);
    c.stop(at + 1.4);
    m.stop(at + 1.4);
  };
  const sweep = (at: number, len: number, up: boolean, p = 1) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const flt = ac.createBiquadFilter();
    flt.type = "bandpass";
    flt.Q.value = 1.1;
    flt.frequency.setValueAtTime(up ? 280 : 4200, at);
    flt.frequency.exponentialRampToValueAtTime(up ? 5200 : 300, at + len);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.34 * p, at + len * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(flt).connect(g).connect(airBus);
    s.start(at);
    s.stop(at + len + 0.02);
  };

  /* One: a keyboard, and one low string waiting underneath. */
  for (const [i, k] of typing(COPY[lang].say).entries()) {
    if (k.text === " ") {
      hit(k.at, 150, 90, 0.03, 0.07, 0.34, keyBus);
      hiss(k.at, 0.02, 1500, 1, 0.26, keyBus);
    } else {
      hiss(k.at, 0.016, 2300 + (i % 5) * 210, 1.6, 0.62, keyBus);
      hit(k.at, 330 + (i % 4) * 26, 210, 0.02, 0.045, 0.16, keyBus);
    }
  }
  [0, 1, 2].forEach((t) => pluck(t, t === 1 ? 45 : 38, 0.62));
  hit(ENTER, 190, 70, 0.05, 0.16, 0.7, keyBus);
  hiss(ENTER, 0.04, 1300, 0.9, 0.6, keyBus);
  sweep(ENTER - 0.02, 0.4, true, 0.9);
  pluck(ENTER + 0.25, 50, 0.95);
  pluck(ENTER + 0.25, 57, 0.7, string2);
  na(ENTER + 0.25, 0.5);
  na(ENTER + 0.5, 0.7);
  na(ENTER + 0.625, 0.8);

  /* The groove: kick on one and three, hand drums around it. */
  const groove = (from: number, to: number, o: { kick?: boolean; hands?: number; shake?: number } = {}) => {
    for (let b = 0; from + b * 0.25 < to - 0.01; b++) {
      const at = from + b * 0.25;
      const s = b % 8;
      if (o.kick !== false && (s === 0 || s === 3 || s === 4)) kick(at, s === 3 ? 0.62 : 1);
      if (o.hands) {
        if (s === 2 || s === 6) na(at, o.hands);
        if (s === 5 || s === 7) ge(at, o.hands * 0.85);
        if (s === 1) na(at + 0.125, o.hands * 0.45);
      }
      if (o.shake) {
        shake(at, (b % 2 ? 1 : 0.5) * o.shake);
        shake(at + 0.125, 0.4 * o.shake);
      }
    }
  };
  const walk = (at: number, root: number, p = 1) => [[0, 0], [0.75, 0], [1, 7], [1.5, 12]].forEach(([dt, up]) => bass(at + dt, root + up, dt ? 0.3 : 0.5, (dt ? 0.72 : 1) * p));

  /* Two: posters drop, each with its note. */
  groove(CUT.posters, CUT.looks, { hands: 0.55, shake: 0.35 });
  walk(4, 38, 0.85);
  walk(6, 35);
  DROPS.forEach((t, i) => {
    pluck(t, [62, 66, 69, 71, 74, 69, 78, 76][i], 0.95);
    pluck(t + 0.125, [50, 54, 57, 59, 62, 57, 66, 64][i], 0.4, string2);
  });
  pluck(7, 74, 0.7);
  pluck(7.5, 71, 0.7);
  pluck(7.75, 69, 0.7);

  /* Three: a stamp on every beat. */
  groove(CUT.looks, CUT.voice, { hands: 0.8, shake: 0.6 });
  walk(8, 43);
  walk(10, 45);
  [67, 71, 74, 79, 69, 73, 76, 81].forEach((n, i) => {
    const at = CUT.looks + i * 0.5;
    pluck(at, n, 0.95);
    pluck(at, n - 12, 0.7, string2);
    pluck(at + 0.25, n + (i % 2 ? -2 : 2), 0.36);
    // The groove leaves every second beat open. The stamps fill it.
    if (i % 2) kick(at, 0.85);
  });

  /* Four: the voice. The drums step back and the string says the words. */
  groove(CUT.voice, CUT.bangla - 0.5, { hands: 0.4, shake: 0.4 });
  walk(12, 35);
  bass(14, 43, 0.5);
  bass(14.75, 43, 0.3, 0.7);
  bass(15, 45, 0.45);
  SPOKEN[lang].forEach((t, i) => pluck(t, [71, 74, 76, 78, 71, 74, 76, 81, 78][i], 1));
  sweep(15.35, 0.62, false, 0.6);

  /* Five: a breath. One string and its echo, then the signs. */
  pluck(CUT.bangla, 38, 0.8);
  pluck(CUT.bangla, 50, 0.6, string2);
  bass(CUT.bangla, 38, 1.4, 0.5);
  kick(CUT.bangla, 0.45);
  SIGNS.forEach((t, i) => {
    const n = [[62, 66, 69], [64, 69, 73], [66, 71, 74]][i];
    n.forEach((x, k) => pluck(t + k * 0.09, x, 0.95));
    ge(t, 0.8);
    na(t + 0.25, 0.5);
    na(t + 0.5, 0.4);
    na(t + 0.75, 0.6);
    bass(t, [38, 45, 43][i], 0.7, 0.8);
  });
  na(19.5, 0.6);
  na(19.75, 0.7);
  pluck(19.5, 73, 0.6);
  pluck(19.75, 76, 0.6);

  /* Six: a question, and its answer. */
  groove(CUT.play, CUT.price, { hands: 0.65, shake: 0.5 });
  walk(20, 38);
  walk(22, 37);
  [[20, 74], [20.25, 71], [20.5, 69], [20.75, 71]].forEach(([t, n]) => pluck(t, n, 0.75));
  hiss(PICK, 0.02, 2600, 1.2, 0.5, keyBus);
  bell(PICK + 0.02, 81);
  bell(PICK + 0.14, 86);
  [[21.5, 78], [21.75, 76], [22, 73]].forEach(([t, n]) => pluck(t, n, 0.75));
  FLIPS.forEach((t, i) => {
    hiss(t, 0.05, 1900, 0.9, 0.42, keyBus);
    kick(t, i === 1 ? 0.3 : 0.8);
    na(t, 0.6);
    pluck(t + 0.01, [69, 73, 76][i], 0.95);
    pluck(t + 0.165, [73, 76, 81][i], 0.6, string2);
  });

  /* Seven: the price. */
  groove(CUT.price, CUT.end - 0.25, { hands: 0.7, shake: 0.5 });
  walk(24, 43);
  pluck(24, 67, 1);
  pluck(24, 55, 0.8, string2);
  TICKS.forEach((t, i) => {
    pluck(t, [71, 74, 76][i], 1);
    pluck(t, [59, 62, 64][i], 0.6, string2);
    kick(t, i === 1 ? 0.3 : 0.8);
    na(t, 0.6);
  });
  na(25.625, 0.6);
  na(25.75, 0.8);
  na(25.875, 0.7);

  /* Eight: home. */
  kick(CUT.end, 0.45);
  bass(CUT.end, 38, 2.4, 0.6);
  [50, 57, 62, 66, 69, 74].forEach((n, i) => pluck(CUT.end + i * 0.06, n, 0.9, i % 2 ? string2 : string));
  ge(26.5, 0.5);
  [[27, 78], [27.25, 76], [27.5, 74], [28, 69]].forEach(([t, n]) => pluck(t, n, 0.66));
  bell(28.5, 86, 0.6);
  bass(28, 38, 1.8, 0.6);
  pluck(28.5, 62, 0.6);
  pluck(28.5, 50, 0.6, string2);

  const buffer = await ac.startRendering();
  // A soft last second instead of a cut.
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    for (let i = d.length - RATE * 0.9; i < d.length; i++) d[i] *= Math.cos(((i - (d.length - RATE * 0.9)) / (RATE * 0.9)) * (Math.PI / 2));
  }
  return buffer;
}
