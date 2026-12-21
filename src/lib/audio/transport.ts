/** Plays one mixed buffer and reports the exact position from the audio clock. */
export class Transport {
  private ctx: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private startedAt = 0;
  private offset = 0;
  private wall = 0;
  duration = 0;
  playing = false;

  private context(): AudioContext {
    this.ctx ??= new AudioContext({ latencyHint: "interactive" });
    return this.ctx;
  }

  setBuffer(buffer: AudioBuffer | null, duration: number): void {
    const was = this.playing;
    const at = this.time;
    if (was) this.halt();
    this.buffer = buffer;
    this.duration = duration;
    this.offset = Math.min(at, duration);
    if (was) void this.play();
  }

  get time(): number {
    if (!this.playing) return this.offset;
    const ctx = this.ctx;
    // If the browser is still holding audio back, follow the wall clock so the picture keeps moving.
    if (this.source && ctx && ctx.state === "running") {
      const latency = ctx.outputLatency || ctx.baseLatency || 0;
      return Math.min(this.duration, this.offset + Math.max(0, ctx.currentTime - this.startedAt - latency));
    }
    return Math.min(this.duration, this.offset + (performance.now() - this.wall) / 1000);
  }

  async play(): Promise<void> {
    if (this.playing) return;
    if (this.offset >= this.duration - 0.03) this.offset = 0;
    this.playing = true;
    this.wall = performance.now();
    if (!this.buffer) return;
    const ctx = this.context();
    if (ctx.state !== "running") await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 250))]);
    if (!this.playing) return;
    const src = ctx.createBufferSource();
    src.buffer = this.buffer;
    src.connect(ctx.destination);
    this.startedAt = ctx.currentTime;
    this.wall = performance.now();
    src.start(0, this.offset);
    this.source = src;
  }

  private halt(): void {
    this.offset = this.time;
    this.playing = false;
    try {
      this.source?.stop();
    } catch {
      /* it had already ended */
    }
    this.source?.disconnect();
    this.source = null;
  }

  pause(): void {
    if (this.playing) this.halt();
  }

  seek(t: number): void {
    const was = this.playing;
    if (was) this.halt();
    this.offset = Math.max(0, Math.min(this.duration, t));
    if (was) void this.play();
  }

  dispose(): void {
    this.halt();
    void this.ctx?.close();
    this.ctx = null;
    this.buffer = null;
  }
}
