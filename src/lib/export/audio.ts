/** Packs sound into one small file: AAC where the browser can, plain WAV where it cannot. */
export async function encodeAudio(buffer: AudioBuffer, bitrate = 128_000): Promise<Blob> {
  try {
    const mb = await import("mediabunny");
    if (!(await mb.canEncodeAudio("aac", { numberOfChannels: buffer.numberOfChannels, sampleRate: buffer.sampleRate, bitrate }))) (await import("@mediabunny/aac-encoder")).registerAacEncoder();
    const target = new mb.BufferTarget();
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const track = new mb.AudioBufferSource({ codec: "aac", bitrate });
    output.addAudioTrack(track);
    await output.start();
    await track.add(buffer);
    track.close();
    await output.finalize();
    return new Blob([target.buffer!], { type: "audio/mp4" });
  } catch (e) {
    console.warn("AAC is not available, so the sound is stored as WAV.", e);
    return toWav(buffer);
  }
}

export function toWav(b: AudioBuffer): Blob {
  const n = b.numberOfChannels;
  const out = new DataView(new ArrayBuffer(44 + b.length * n * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  out.setUint32(4, 36 + b.length * n * 2, true);
  text(8, "WAVEfmt ");
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, n, true);
  out.setUint32(24, b.sampleRate, true);
  out.setUint32(28, b.sampleRate * n * 2, true);
  out.setUint16(32, n * 2, true);
  out.setUint16(34, 16, true);
  text(36, "data");
  out.setUint32(40, b.length * n * 2, true);
  const ch = Array.from({ length: n }, (_, i) => b.getChannelData(i));
  for (let i = 0, at = 44; i < b.length; i++) for (let c = 0; c < n; c++, at += 2) out.setInt16(at, Math.max(-1, Math.min(1, ch[c][i])) * 32767, true);
  return new Blob([out.buffer], { type: "audio/wav" });
}
