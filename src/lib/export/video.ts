import { ensureFonts } from "../renderer/fonts";
import { renderFrame } from "../renderer/renderFrame";
import { loadProjectImages } from "../images";
import { buildMix } from "../audio/mix";
import { DIMENSIONS, type VideoProject } from "../schema";
import { getTheme } from "../themes/registry";

export interface ExportOptions {
  /** Pixels on the short side. */
  quality: 720 | 1080;
  fps: 30 | 60;
}
export type ExportStage = "prepare" | "render" | "finish";
export interface ExportProgress {
  stage: ExportStage;
  frame: number;
  frames: number;
  /** Seconds left, once there is enough to go on. */
  eta: number | null;
}
export interface ExportResult {
  blob: Blob;
  mime: string;
  ext: "mp4" | "webm";
  width: number;
  height: number;
  /** Which path was used, for the note under the download button. */
  method: string;
}

export const exportSize = (p: Pick<VideoProject, "aspect">, quality: number) => {
  const { w, h } = DIMENSIONS[p.aspect];
  const s = quality / 1080;
  return { width: Math.round((w * s) / 2) * 2, height: Math.round((h * s) / 2) * 2, scale: s };
};

const bitrateFor = (w: number, h: number, fps: number) => Math.round(w * h * fps * (fps > 30 ? 0.085 : 0.12));

/** Gives the page a moment to breathe without the 4 ms (or 1 s, in a hidden tab) penalty of setTimeout. */
const channel = typeof MessageChannel !== "undefined" ? new MessageChannel() : null;
const yieldNow = () =>
  new Promise<void>((r) => {
    if (!channel) return void setTimeout(r, 0);
    channel.port1.onmessage = () => r();
    channel.port2.postMessage(0);
  });

export async function exportVideo(p: VideoProject, o: ExportOptions, onProgress: (p: ExportProgress) => void, signal?: AbortSignal): Promise<ExportResult> {
  const frames = Math.max(1, Math.round(p.duration * o.fps));
  onProgress({ stage: "prepare", frame: 0, frames, eta: null });
  const [mix, images] = await Promise.all([buildMix(p), loadProjectImages(p), ensureFonts(p.themeId)]);
  signal?.throwIfAborted();

  const { width, height, scale } = exportSize(p, o.quality);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: false })!;
  ctx.imageSmoothingQuality = "high";
  const theme = getTheme(p.themeId);
  const paint = (t: number) => {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    renderFrame(ctx, p, theme, t, { images });
  };

  if (typeof VideoEncoder === "undefined") return recordRealtime(p, canvas, paint, mix, o, onProgress, signal);

  const mb = await import("mediabunny");
  const bitrate = bitrateFor(width, height, o.fps);
  const video = { width, height, bitrate, frameRate: o.fps };
  const h264 = await mb.canEncodeVideo("avc", video);
  let audioCodec: "aac" | "opus" = "aac";
  if (h264) {
    if (!(await mb.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: mix.sampleRate, bitrate: 192_000 }))) {
      // Firefox and Linux have no built-in AAC encoder. FFmpeg's, compiled to WebAssembly, takes over.
      try {
        (await import("@mediabunny/aac-encoder")).registerAacEncoder();
      } catch {
        audioCodec = "opus";
      }
    }
  } else audioCodec = "opus";
  const webmCodec = h264 ? null : await mb.getFirstEncodableVideoCodec(["vp9", "vp8", "av1"], video);
  if (!h264 && !webmCodec) return recordRealtime(p, canvas, paint, mix, o, onProgress, signal);

  const target = new mb.BufferTarget();
  const output = new mb.Output({ format: h264 ? new mb.Mp4OutputFormat({ fastStart: "in-memory" }) : new mb.WebMOutputFormat(), target });
  const vs = new mb.CanvasSource(canvas, { codec: h264 ? "avc" : webmCodec!, bitrate, keyFrameInterval: 2, latencyMode: "quality" });
  const as = new mb.AudioBufferSource({ codec: audioCodec, bitrate: audioCodec === "aac" ? 192_000 : 160_000 });
  output.addVideoTrack(vs, { frameRate: o.fps });
  output.addAudioTrack(as);
  output.setMetadataTags({ title: p.name || "Chitro video" });
  await output.start();
  try {
    const audioDone = as.add(mix).then(() => as.close());
    // Surfaced by the await below. This only stops an early failure being reported as unhandled.
    audioDone.catch(() => {});
    const began = performance.now();
    let last = 0;
    for (let i = 0; i < frames; i++) {
      signal?.throwIfAborted();
      paint(i / o.fps);
      await vs.add(i / o.fps, 1 / o.fps);
      const now = performance.now();
      if (now - last > 90 || i === frames - 1) {
        last = now;
        const spent = (now - began) / 1000;
        onProgress({ stage: "render", frame: i + 1, frames, eta: i > o.fps ? (spent / (i + 1)) * (frames - i - 1) : null });
        await yieldNow();
      }
    }
    vs.close();
    onProgress({ stage: "finish", frame: frames, frames, eta: 0 });
    await audioDone;
    await output.finalize();
  } catch (e) {
    await output.cancel().catch(() => {});
    throw e;
  }
  const mime = h264 ? "video/mp4" : "video/webm";
  return { blob: new Blob([target.buffer!], { type: mime }), mime, ext: h264 ? "mp4" : "webm", width, height, method: `WebCodecs, ${h264 ? "H.264" : webmCodec!.toUpperCase()} + ${audioCodec.toUpperCase()}` };
}

/** Last resort for old browsers: plays the video once in real time and records the screen canvas. */
async function recordRealtime(p: VideoProject, canvas: HTMLCanvasElement, paint: (t: number) => void, mix: AudioBuffer, o: ExportOptions, onProgress: (p: ExportProgress) => void, signal?: AbortSignal): Promise<ExportResult> {
  if (typeof MediaRecorder === "undefined") throw new Error("This browser cannot make videos. Use a current version of Chrome, Edge, Firefox or Safari.");
  const mime = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "video/webm";
  const ac = new AudioContext();
  await ac.resume();
  const dest = ac.createMediaStreamDestination();
  const src = ac.createBufferSource();
  src.buffer = mix;
  src.connect(dest);
  const stream = canvas.captureStream(o.fps);
  dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrateFor(canvas.width, canvas.height, o.fps) });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise<void>((r) => (rec.onstop = () => r()));
  const frames = Math.round(p.duration * o.fps);
  paint(0);
  rec.start(1000);
  const t0 = ac.currentTime;
  src.start();
  try {
    await new Promise<void>((resolve, reject) => {
      const tick = () => {
        if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
        const t = ac.currentTime - t0;
        paint(Math.min(t, p.duration));
        onProgress({ stage: "render", frame: Math.min(frames, Math.round(t * o.fps)), frames, eta: Math.max(0, p.duration - t) });
        if (t >= p.duration) resolve();
        else requestAnimationFrame(tick);
      };
      tick();
    });
  } finally {
    if (rec.state !== "inactive") rec.stop();
    await stopped;
    void ac.close();
  }
  const type = mime.split(";")[0];
  return { blob: new Blob(chunks, { type }), mime: type, ext: type.includes("mp4") ? "mp4" : "webm", width: canvas.width, height: canvas.height, method: "MediaRecorder" };
}
