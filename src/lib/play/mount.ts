import type { ImageMap } from "../renderer/env";
import { renderFrame } from "../renderer/renderFrame";
import { DIMENSIONS, type VideoProject } from "../schema";
import { getTheme } from "../themes/registry";
import { SPIN, isInteractive, spun, type Hit } from "./state";
import { Story, type Feedback } from "./story";

/**
 * The player for interactive videos. It is plain DOM without a framework, because the same file
 * runs inside the studio and inside a page that people export and open anywhere.
 */
export interface MountOptions {
  /** The player has the whole window, so it may take the keyboard as soon as it appears. */
  owns?: boolean;
  project: VideoProject;
  images?: ImageMap;
  /** Voice and effects, following the story. */
  voice?: string | null;
  /** Music, which keeps playing while the story waits. */
  music?: string | null;
  musicVolume?: number;
  onClose?: () => void;
  /** Starts at once instead of showing the start button. */
  autoplay?: boolean;
}
export interface Mounted {
  story: Story;
  /** Sound that was ready later than the pictures. It joins in at the moment being shown. */
  sound(s: { voice?: string | null; music?: string | null; volume: number }): void;
  destroy(): void;
}

const WORDS = {
  en: { start: "Start", play: "Play", pause: "Pause", back: "Back", next: "Next", skip: "Skip", go: "Continue", mute: "Sound off", unmute: "Sound on", full: "Full screen", close: "Close", again: "Play again", answer: "Tap your answer", choose: "Choose one", flip: "Tap the cards", slide: "Drag the line", spin: "Tap to spin", open: "Open one box", turn: "Swipe to turn" },
  bn: { start: "শুরু করুন", play: "চালান", pause: "থামান", back: "আগে", next: "পরে", skip: "বাদ দিন", go: "এগিয়ে যান", mute: "শব্দ বন্ধ", unmute: "শব্দ চালু", full: "পুরো পর্দা", close: "বন্ধ করুন", again: "আবার চালান", answer: "উত্তরে চাপুন", choose: "একটি বেছে নিন", flip: "কার্ডে চাপুন", slide: "দাগটি টানুন", spin: "ঘোরাতে চাপুন", open: "একটি বাক্স খুলুন", turn: "আঙুল টেনে ঘোরান" },
};

const ICON: Record<string, string> = {
  play: `<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>`,
  pause: `<path d="M8 5v14M16 5v14"/>`,
  back: `<path d="M15 5l-7 7 7 7"/>`,
  next: `<path d="M9 5l7 7-7 7"/>`,
  sound: `<path d="M4 9.5v5h3.5L12 18.500V5.500L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>`,
  silent: `<path d="M4 9.500v5h3.500L12 18.500V5.500L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>`,
  full: `<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>`,
  close: `<path d="M6 6l12 12M18 6L6 18"/>`,
  again: `<path d="M4 12a8 8 0 1 0 2.600-5.900M4 4v4.500h4.500"/>`,
};
const svg = (name: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

const CSS = `
:host{position:absolute;inset:0;display:block;color:#fff;font:600 15px/1.35 var(--f,system-ui),system-ui,"Hind Siliguri","Noto Sans Bengali",sans-serif;-webkit-tap-highlight-color:transparent}
*{box-sizing:border-box}
.room{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;background:var(--bg)}
.frame{position:relative;container-type:size;touch-action:none;user-select:none;-webkit-user-select:none}
canvas{display:block;width:100%;height:100%}
.spot{position:absolute;margin:0;padding:0;border:0;background:none;border-radius:18px;cursor:pointer;color:transparent;font-size:0;outline-offset:3px}
.spot:focus-visible{outline:4px solid #fff;box-shadow:0 0 0 8px rgba(0,0,0,.55)}
button{font:inherit;color:inherit;cursor:pointer}
.bar{position:absolute;left:0;right:0;top:0;display:flex;gap:4px;padding:12px 12px 26px;background:linear-gradient(rgba(0,0,0,.46),transparent);align-items:center;transition:opacity .25s}
.segs{flex:1;display:flex;gap:4px;height:4px}
.segs i{flex:1;border-radius:4px;background:rgba(255,255,255,.34);overflow:hidden}
.segs i b{display:block;height:100%;width:100%;background:#fff;transform-origin:0 50%;transform:scaleX(0)}
.segs i.ask{background:rgba(255,255,255,.34);box-shadow:0 0 0 1.500px rgba(255,255,255,.75)}
.b{display:grid;place-items:center;width:40px;height:40px;border:0;background:none;border-radius:12px;flex:none;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}
.b:hover{background:rgba(255,255,255,.18)}
.b:focus-visible,.pill:focus-visible{outline:3px solid #fff;outline-offset:2px}
.foot{position:absolute;left:0;right:0;bottom:0;padding:26px 16px calc(18px + env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center;align-items:center;pointer-events:none;flex-wrap:wrap}
.tip{background:rgba(8,12,14,.84);padding:10px 18px;border-radius:99px;display:flex;gap:9px;align-items:center;animation:up .4s cubic-bezier(.2,1.300,.4,1) both}
.tip::before{content:"";width:9px;height:9px;border-radius:9px;background:var(--hot);animation:beat 1.200s infinite}
.pill{pointer-events:auto;border:0;background:#fff;color:#0c1114;border-radius:99px;padding:10px 20px;animation:up .4s cubic-bezier(.2,1.300,.4,1) both}
.pill.quiet{background:rgba(8,12,14,.6);color:#fff}
.cover{position:absolute;inset:0;border:0;background:none;width:100%}
.cover span{position:absolute;left:50%;bottom:9%;translate:-50%;white-space:nowrap;display:flex;align-items:center;gap:12px;background:#fff;color:#0c1114;padding:.84em 1.58em .84em 1.26em;border-radius:99px;font-size:17px;font-size:clamp(14px,4.2cqh,19px);box-shadow:0 14px 50px rgba(0,0,0,.4);transition:transform .25s cubic-bezier(.2,1.600,.4,1)}
.cover:hover span{transform:scale(1.060)}
.cover:active span{transform:scale(.95)}
@container (max-height:190px){.cover span{font-size:13px;bottom:4%}}
.flash{position:absolute;inset:0;pointer-events:none;opacity:0}
.say{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
[hidden]{display:none!important}
@keyframes up{from{transform:translateY(26px);opacity:0}}
@keyframes beat{50%{transform:scale(1.700);opacity:.5}}
@media (prefers-reduced-motion:reduce){.tip,.pill,.tip::before{animation:none}}
`;

/** How far a finger moves to turn the ring by one card, in full-size pixels. */
const CARD = 480;

/** Small sounds made on the spot, so an exported page carries no extra files. */
function chime(ac: AudioContext, kind: Feedback["kind"]): void {
  const notes: [number, number][] = kind === "right" ? [[660, 0], [880, 0.09], [1320, 0.18]] : kind === "wrong" ? [[210, 0], [160, 0.12]] : kind === "open" ? [[392, 0.52], [523, 0.6], [659, 0.68], [1047, 0.78]] : kind === "turn" ? [[330, 0]] : [[520, 0]];
  if (kind === "spin") {
    // A click for every peg that passes the pointer, then a small fanfare where it stops.
    notes.length = 0;
    for (let s = 0, last = 0; s < SPIN; s += 0.01) {
      const peg = Math.floor(spun(s) * 40);
      if (peg > last && notes.length < 44) notes.push([1150 + (peg % 2) * 90, s]);
      last = Math.max(last, peg);
    }
    notes.push([523, SPIN], [659, SPIN + 0.09], [784, SPIN + 0.18], [1047, SPIN + 0.28]);
  }
  for (const [hz, at] of notes) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    const t = ac.currentTime + at;
    const tick = hz > 1100 && kind === "spin";
    const long = tick ? 0.035 : 0.24;
    o.type = kind === "wrong" ? "sawtooth" : "sine";
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(kind === "wrong" ? 0.05 : tick ? 0.045 : 0.14, t + (tick ? 0.002 : 0.012));
    g.gain.exponentialRampToValueAtTime(0.0006, t + long);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + long + 0.02);
  }
}

export function mountPlayer(host: HTMLElement, o: MountOptions): Mounted {
  const p = o.project;
  const theme = getTheme(p.themeId);
  const T = WORDS[p.language];
  const { w: W, h: H } = DIMENSIONS[p.aspect];
  const story = new Story(p);
  const box = document.createElement("div");
  const root = box.attachShadow({ mode: "open" });
  host.append(box);
  root.innerHTML = `<style>${CSS}</style><div class="room"><div class="frame"><canvas></canvas><button class="cover" data-do="start"><span>${svg("play")}${T.start}</span></button><div class="spots"></div><div class="flash"></div>
<div class="bar"><div class="segs">${p.scenes.map((s) => `<i class="${isInteractive(s) ? "ask" : ""}" style="flex-grow:${(s.end - s.start).toFixed(2)}"><b></b></i>`).join("")}</div>
<button class="b" data-do="toggle"></button><button class="b" data-do="mute"></button><button class="b" data-do="full" aria-label="${T.full}" title="${T.full}">${svg("full")}</button>${o.onClose ? `<button class="b" data-do="close" aria-label="${T.close}" title="${T.close}">${svg("close")}</button>` : ""}</div>
<div class="foot"></div></div></div><div class="say" role="status" aria-live="polite"></div>`;
  const $ = <E extends HTMLElement>(q: string) => root.querySelector<E>(q)!;
  box.style.setProperty("--bg", theme.background.stops[0].color);
  box.style.setProperty("--hot", theme.palette.accent);
  box.style.setProperty("--f", `"${theme.type.body.latin}","${theme.type.body.bengali}"`);
  box.lang = p.language;
  const frame = $(".frame");
  const canvas = $<HTMLCanvasElement>("canvas");
  const ctx = canvas.getContext("2d")!;
  const spots = $(".spots");
  const foot = $(".foot");
  const cover = $<HTMLButtonElement>(".cover");
  const say = $(".say");
  const segs = [...root.querySelectorAll<HTMLElement>(".segs i b")];

  let voice: HTMLAudioElement | null = null;
  let music: HTMLAudioElement | null = null;
  let loud = 0.6;
  const sound: Mounted["sound"] = (s) => {
    voice = s.voice ? new Audio(s.voice) : null;
    music = s.music ? new Audio(s.music) : null;
    if (music) music.loop = true;
    loud = s.volume;
  };
  sound({ voice: o.voice, music: o.music, volume: o.musicVolume ?? 0.6 });
  let ac: AudioContext | null = null;
  let begun = false;
  let paused = true;
  let muted = false;
  let raf = 0;
  let before = 0;
  let jumps = story.jumps;
  let shown = "";
  let sized = "";
  const look = { x: 0, y: 0 };
  const aim = { x: 0, y: 0 };
  let dragging: Hit | null = null;
  /** A ring of cards under the finger: where it began, how fast it goes, and whether it moved at all. */
  let turning: { x: number; pos: number; last: number; at: number; speed: number; moved: boolean } | null = null;
  let swallow = false;
  /** Until then a tap beside the buttons does nothing, so an eager second tap never pauses or skips what the first one began. */
  let quiet = 0;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------- drawing */

  const bare: VideoProject = { ...p, options: { ...p.options, captions: false } };
  const paint = () => {
    const rw = box.clientWidth || 1;
    const rh = box.clientHeight || 1;
    const k = Math.min(rw / W, rh / H);
    const px = Math.min(W, Math.round(W * k * Math.min(2, devicePixelRatio || 1)));
    const key = `${rw}x${rh}x${px}`;
    if (key !== sized) {
      sized = key;
      frame.style.width = `${W * k}px`;
      frame.style.height = `${H * k}px`;
      canvas.width = px;
      canvas.height = Math.round((px * H) / W);
    }
    ctx.setTransform(px / W, 0, 0, px / W, 0, 0);
    const poster = p.scenes[0] ? Math.min(2, (p.scenes[0].end - p.scenes[0].start) * 0.75) : 0;
    // While it waits for an answer, its buttons take the place of the captions.
    renderFrame(ctx, begun && !story.asks ? p : bare, theme, begun ? story.time : poster, { images: o.images, play: story.play, look });
  };

  /** Real buttons lie over the painted ones, so a keyboard or a screen reader can use them. */
  const placeSpots = () => {
    const hits = begun ? story.play.hits : [];
    while (spots.children.length > hits.length) spots.lastChild!.remove();
    hits.forEach((h, i) => {
      let b = spots.children[i] as HTMLButtonElement | undefined;
      if (!b) {
        b = document.createElement("button");
        b.className = "spot";
        spots.append(b);
      }
      b.dataset.i = String(i);
      if (b.ariaLabel !== h.label) b.ariaLabel = h.label;
      b.style.cssText = `left:${(h.x / W) * 100}%;top:${(h.y / H) * 100}%;width:${(h.w / W) * 100}%;height:${(h.h / H) * 100}%;cursor:${h.kind === "slide" ? "ew-resize" : h.kind === "turn" ? "grab" : "pointer"}`;
    });
  };

  const chrome = () => {
    const s = story.scene;
    const at = p.scenes.indexOf(s);
    segs.forEach((b, i) => {
      const x = p.scenes[i];
      const done = story.phase === "done" ? 1 : i < at ? 1 : i > at ? 0 : (story.time - x.start) / (x.end - x.start);
      b.style.transform = `scaleX(${Math.min(1, done).toFixed(3)})`;
    });
    const asks = begun ? story.asks : null;
    const state = `${asks}|${story.phase === "done"}|${paused}|${muted}|${s.id}|${asks === "slide" && s.id in story.play.slides}`;
    if (state === shown) return;
    shown = state;
    const toggle = $<HTMLButtonElement>('[data-do="toggle"]');
    toggle.innerHTML = svg(paused ? "play" : "pause");
    toggle.ariaLabel = toggle.title = paused ? T.play : T.pause;
    const mute = $<HTMLButtonElement>('[data-do="mute"]');
    mute.innerHTML = svg(muted ? "silent" : "sound");
    mute.ariaLabel = mute.title = muted ? T.unmute : T.mute;
    if (story.phase === "done") foot.innerHTML = `<button class="pill" data-do="again">${T.again}</button>`;
    else if (asks) {
      const free = asks === "slide" || asks === "flip" || asks === "turn";
      foot.innerHTML = `<span class="tip">${T[asks]}</span><button class="pill ${free ? "" : "quiet"}" data-do="next">${free ? T.go : T.skip}</button>`;
      say.textContent = `${s.headline}. ${T[asks]}`;
    } else foot.innerHTML = "";
  };

  /* ------------------------------------------------------------ sound */

  const syncSound = () => {
    const live = begun && !paused && story.phase === "playing";
    if (voice) {
      if (jumps !== story.jumps || Math.abs(voice.currentTime - story.time) > 0.6) voice.currentTime = story.time;
      if (live && voice.paused && story.time < p.duration - 0.05) void voice.play().catch(() => {});
      else if (!live && !voice.paused) voice.pause();
    }
    jumps = story.jumps;
    if (music) {
      const on = begun && !paused;
      if (on && music.paused) void music.play().catch(() => {});
      else if (!on && !music.paused) music.pause();
      // A little quieter under the voice, a little fuller while the story waits.
      const want = loud * (live && p.audioId ? 0.42 : 1);
      music.volume = Math.max(0, Math.min(1, music.volume + (want - music.volume) * 0.08));
    }
    for (const a of [voice, music]) if (a) a.muted = muted;
  };

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = before ? Math.min(0.1, (now - before) / 1000) : 0;
    before = now;
    if (begun && !paused) {
      const heard = voice && !voice.paused && !voice.seeking && story.phase === "playing" ? voice.currentTime : undefined;
      story.advance(dt, heard);
    }
    look.x += (aim.x - look.x) * 0.1;
    look.y += (aim.y - look.y) * 0.1;
    if (begun) syncSound();
    paint();
    placeSpots();
    chrome();
  };

  /* --------------------------------------------------------- touching */

  const react = (f: Feedback | null) => {
    if (!f) return;
    if (f.kind === "link") {
      if (f.url) window.open(f.url, "_blank", "noopener,noreferrer");
      return;
    }
    if (f.kind !== "slide" && !muted && ac) chime(ac, f.kind);
    if (f.kind === "right" || f.kind === "wrong") {
      navigator.vibrate?.(f.kind === "right" ? 30 : [30, 60, 30]);
      if (!calm) $(".flash").animate([{ opacity: 0.32, background: f.kind === "right" ? "#12a56b" : "#e5484d" }, { opacity: 0, background: f.kind === "right" ? "#12a56b" : "#e5484d" }], { duration: 520, easing: "ease-out" });
    }
  };
  const start = () => {
    begun = true;
    paused = false;
    cover.hidden = true;
    ac ??= typeof AudioContext === "undefined" ? null : new AudioContext();
    void ac?.resume();
    box.focus({ preventScroll: true });
  };
  const toggle = () => {
    if (!begun) return start();
    if (story.phase === "done") return story.restart();
    paused = !paused;
  };
  const act: Record<string, () => void> = {
    start, toggle,
    mute: () => (muted = !muted),
    next: () => story.next(),
    back: () => story.back(),
    again: () => {
      story.restart();
      paused = false;
    },
    full: () => void (document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen?.()),
    close: () => o.onClose?.(),
  };
  const point = (e: PointerEvent): [number, number] => {
    const r = frame.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  const hitOf = (e: Event) => {
    const i = (e.composedPath()[0] as HTMLElement).dataset?.i;
    return i === undefined ? null : (story.play.hits[Number(i)] ?? null);
  };

  const onDown = (e: PointerEvent) => {
    const h = hitOf(e);
    swallow = false;
    if (h?.kind === "turn") {
      turning = { x: point(e)[0], pos: story.facing, last: point(e)[0], at: e.timeStamp, speed: 0, moved: false };
      return;
    }
    if (h?.kind !== "slide") return;
    dragging = { ...h };
    box.setPointerCapture(e.pointerId);
    story.act(dragging, point(e)[0]);
    e.preventDefault();
  };
  const onMove = (e: PointerEvent) => {
    if (dragging) story.act(dragging, point(e)[0]);
    if (turning) {
      const x = point(e)[0];
      if (!turning.moved && Math.abs(x - turning.x) > 14) {
        turning.moved = true;
        box.setPointerCapture(e.pointerId);
      }
      if (turning.moved) {
        turning.speed = (x - turning.last) / Math.max(1, e.timeStamp - turning.at);
        turning.last = x;
        turning.at = e.timeStamp;
        story.turnTo(turning.pos - (x - turning.x) / CARD, false);
      }
    }
    if (calm) return;
    const r = box.getBoundingClientRect();
    aim.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    aim.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const onUp = (e: PointerEvent) => {
    dragging = null;
    if (turning?.moved) {
      // A quick flick carries it on to the next card, a slow drag lets it fall into place.
      const still = e.timeStamp - turning.at > 90;
      const pos = turning.pos - (turning.last - turning.x) / CARD;
      const flick = still ? 0 : Math.max(-0.7, Math.min(0.7, turning.speed * -0.32));
      story.turnTo(Math.round(pos + flick), true);
      swallow = true;
    }
    turning = null;
  };
  const onLeave = () => {
    aim.x = aim.y = 0;
  };
  const onClick = (e: MouseEvent) => {
    // The end of a drag is not a tap.
    if (swallow) {
      swallow = false;
      return;
    }
    const el = (e.composedPath() as HTMLElement[]).find((n) => n.dataset?.do);
    if (el) {
      act[el.dataset.do!]?.();
      return;
    }
    const h = hitOf(e);
    if (h) {
      if (h.kind !== "slide") react(story.act(h));
      if (h.kind !== "turn") quiet = e.timeStamp + (h.kind === "spin" ? SPIN * 1000 : 700);
      return;
    }
    if (!begun || e.timeStamp < quiet) return;
    // Like stories: the edges go back and forth, the middle pauses.
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    if (x < 0.24) story.back();
    else if (x > 0.76) story.next();
    else toggle();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = (e.composedPath()[0] as HTMLElement).tagName === "BUTTON";
    const n = Number(e.key);
    const picks = story.play.hits.filter((h) => h.kind === "pick" || h.kind === "flip");
    const slide = story.play.hits.find((h) => h.kind === "slide");
    if (n >= 1 && n <= picks.length) react(story.act(picks[n - 1]));
    else if (slide && begun && (e.key === "ArrowLeft" || e.key === "ArrowRight") && onButton) {
      const now = story.play.slides[story.scene.id] ?? 0.5;
      story.act(slide, slide.x + slide.w * Math.max(0, Math.min(1, now + (e.key === "ArrowLeft" ? -0.06 : 0.06))));
    } else if (begun && (e.key === "ArrowLeft" || e.key === "ArrowRight") && (story.asks === "turn" || (onButton && story.play.hits.some((h) => h.kind === "turn")))) react(story.act({ kind: "turn", index: e.key === "ArrowLeft" ? -1 : 1 }));
    else if (e.key === "ArrowRight") story.next();
    else if (e.key === "ArrowLeft") story.back();
    else if (e.key === " " && !onButton) toggle();
    else if (e.key === "m") muted = !muted;
    else if (e.key === "Escape" && o.onClose && !document.fullscreenElement) o.onClose();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  box.tabIndex = -1;
  box.style.outline = "none";
  box.addEventListener("pointerdown", onDown);
  box.addEventListener("pointermove", onMove);
  box.addEventListener("pointerup", onUp);
  box.addEventListener("pointercancel", onUp);
  box.addEventListener("pointerleave", onLeave);
  box.addEventListener("click", onClick);
  box.addEventListener("keydown", onKey);
  if (o.autoplay) start();
  // Inside a bigger page, focus belongs to whatever the reader is doing. Only a player with the window to itself takes it.
  else if (o.owns) cover.focus({ preventScroll: true });
  raf = requestAnimationFrame(loop);

  return {
    story,
    sound,
    destroy() {
      cancelAnimationFrame(raf);
      voice?.pause();
      music?.pause();
      void ac?.close();
      box.remove();
    },
  };
}
