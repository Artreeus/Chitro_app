"use client";
import { create } from "zustand";
import { buildMix, mixKey } from "../audio/mix";
import { Transport } from "../audio/transport";
import type { VideoProject } from "../schema";

interface PlayerState {
  time: number;
  playing: boolean;
  mixing: boolean;
  /** Nothing played or scrubbed yet, so the preview shows a finished frame instead of an empty opening one. */
  untouched: boolean;
}
export const usePlayer = create<PlayerState>(() => ({ time: 0, playing: false, mixing: false, untouched: true }));

const transport = typeof window === "undefined" ? null : new Transport();
let key = "";
let job = 0;
let frame = 0;

function tick(): void {
  if (!transport) return;
  const time = transport.time;
  if (time >= transport.duration - 0.005) {
    transport.pause();
    usePlayer.setState({ time: transport.duration, playing: false });
    return;
  }
  usePlayer.setState({ time });
  frame = requestAnimationFrame(tick);
}

export const player = {
  /** Rebuilds the soundtrack when something audible changed. Text edits cost nothing. */
  async sync(p: VideoProject): Promise<void> {
    if (!transport) return;
    const k = `${p.id}|${mixKey(p)}`;
    if (k === key) return;
    const mine = ++job;
    transport.duration = p.duration;
    usePlayer.setState({ mixing: true });
    try {
      const mix = await buildMix(p);
      if (mine !== job) return;
      key = k;
      transport.setBuffer(mix, p.duration);
    } catch (e) {
      if (mine === job) transport.setBuffer(null, p.duration);
      console.warn("The soundtrack could not be built.", e);
    } finally {
      if (mine === job) usePlayer.setState({ mixing: false });
    }
  },
  play(): void {
    if (!transport || transport.playing || !transport.duration) return;
    void transport.play();
    usePlayer.setState({ playing: true, untouched: false });
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  },
  pause(): void {
    transport?.pause();
    cancelAnimationFrame(frame);
    usePlayer.setState({ playing: false, time: transport?.time ?? 0 });
  },
  toggle(): void {
    if (transport?.playing) player.pause();
    else player.play();
  },
  /** Goes to a moment when the scene is fully on screen. Its first frame still shows the scene before it. */
  show(s: { start: number; end: number }): void {
    this.seek(s.start + Math.min(1.6, (s.end - s.start) * 0.7));
  },
  seek(t: number): void {
    transport?.seek(t);
    usePlayer.setState({ time: transport?.time ?? t, untouched: false });
  },
  reset(): void {
    player.pause();
    transport?.setBuffer(null, 0);
    key = "";
    job++;
    usePlayer.setState({ time: 0, playing: false, mixing: false, untouched: true });
  },
};
