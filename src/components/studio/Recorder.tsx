"use client";
import { Mic, Pause, Play, RotateCcw, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { decodeAudio, envelopeOf, toMono16k } from "@/lib/audio/analyze";
import { clock } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { Button, Modal, Slider } from "../ui";
import { VoiceStrip } from "./VoiceStrip";

type Phase = "ready" | "asking" | "count" | "recording" | "paused" | "working" | "review";
interface Rig {
  stream: MediaStream;
  ctx: AudioContext;
  analyser: AnalyserNode;
  rec: MediaRecorder;
}
interface Take {
  blob: Blob;
  buffer: AudioBuffer;
  envelope: number[];
}

/** Records the microphone with a teleprompter, noise suppression and a rumble filter. */
export function Recorder({ open, onClose, script, onDone }: { open: boolean; onClose: () => void; script: string; onDone: (blob: Blob, name: string) => void }) {
  const { L, N, lang } = useLang();
  const [phase, setPhase] = useState<Phase>("ready");
  const [error, setError] = useState("");
  const [count, setCount] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [take, setTake] = useState<Take | null>(null);
  const [size, setSize] = useState(30);
  const [speed, setSpeed] = useState(0.45);
  const rig = useRef<Rig | null>(null);
  const wave = useRef<HTMLCanvasElement>(null);
  const prompter = useRef<HTMLDivElement>(null);
  const alive = useRef(0);

  const release = useCallback(() => {
    alive.current++;
    const r = rig.current;
    rig.current = null;
    if (!r) return;
    if (r.rec.state !== "inactive") {
      r.rec.ondataavailable = null;
      r.rec.onstop = null;
      r.rec.stop();
    }
    r.stream.getTracks().forEach((t) => t.stop());
    void r.ctx.close();
  }, []);
  useEffect(() => release, [release]);

  const close = useCallback(() => {
    release();
    setPhase("ready");
    setTake(null);
    setError("");
    onClose();
  }, [onClose, release]);

  const start = async () => {
    release();
    const me = alive.current;
    setError("");
    setTake(null);
    setElapsed(0);
    setPhase("asking");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotSupportedError");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true } });
      if (me !== alive.current) return stream.getTracks().forEach((t) => t.stop());
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 85;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      const dest = ctx.createMediaStreamDestination();
      src.connect(hp);
      hp.connect(analyser);
      hp.connect(dest);
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(dest.stream, { mimeType, audioBitsPerSecond: 160_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        setPhase("working");
        release();
        try {
          const blob = new Blob(chunks, { type: rec.mimeType });
          const buffer = await decodeAudio(blob);
          setTake({ blob, buffer, envelope: envelopeOf(await toMono16k(buffer)) });
          setPhase("review");
        } catch (e) {
          setError(e instanceof Error ? e.message : String(e));
          setPhase("ready");
        }
      };
      rig.current = { stream, ctx, analyser, rec };
      setPhase("count");
      for (let n = 3; n > 0; n--) {
        setCount(n);
        await new Promise((r) => setTimeout(r, 700));
        if (me !== alive.current) return;
      }
      if (prompter.current) prompter.current.scrollTop = 0;
      rec.start(500);
      setPhase("recording");
    } catch (e) {
      release();
      setPhase("ready");
      const name = e instanceof DOMException ? e.name : "";
      setError(
        name === "NotAllowedError"
          ? L("The microphone is blocked. Click the icon beside the web address, allow the microphone, and try again.", "মাইক্রোফোন বন্ধ করা আছে। ওয়েব ঠিকানার পাশের আইকনে ক্লিক করে মাইক্রোফোনের অনুমতি দিন, তারপর আবার চেষ্টা করুন।")
          : name === "NotFoundError"
            ? L("No microphone was found. Plug one in and try again.", "কোনো মাইক্রোফোন পাওয়া যায়নি। একটি লাগিয়ে আবার চেষ্টা করুন।")
            : L("Recording could not start in this browser. You can upload a file instead.", "এই ব্রাউজারে রেকর্ডিং শুরু করা যায়নি। ফাইল আপলোড করতে পারেন।"),
      );
    }
  };

  // Live wave, timer and teleprompter share one loop.
  useEffect(() => {
    if (phase !== "recording" && phase !== "count") return;
    const data = new Uint8Array(1024);
    const history: number[] = [];
    let last = performance.now();
    let scroll = prompter.current?.scrollTop ?? 0;
    let id = requestAnimationFrame(function tick(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const r = rig.current;
      const c = wave.current;
      if (r && c) {
        r.analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (const v of data) peak = Math.max(peak, Math.abs(v - 128) / 128);
        history.push(Math.min(1, peak * 1.7));
        const w = (c.width = c.clientWidth);
        const h = (c.height = c.clientHeight);
        const g = c.getContext("2d")!;
        const n = Math.floor(w / 4);
        history.splice(0, Math.max(0, history.length - n));
        history.forEach((v, i) => {
          const bar = Math.max(2, v * h);
          g.fillStyle = v > 0.97 ? "#ff8f73" : "#e2f46c";
          g.fillRect(w - (history.length - i) * 4, (h - bar) / 2, 2.5, bar);
        });
      }
      if (phase === "recording") {
        setElapsed((s) => s + dt);
        const p = prompter.current;
        if (p) {
          scroll = Math.abs(p.scrollTop - scroll) > 4 ? p.scrollTop : scroll + dt * speed * 90;
          p.scrollTop = scroll;
        }
      }
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [phase, speed]);

  const load = useCallback(() => Promise.resolve(take?.buffer ?? null), [take]);
  const pause = () => {
    rig.current?.rec.pause();
    setPhase("paused");
  };
  const resume = () => {
    rig.current?.rec.resume();
    setPhase("recording");
  };
  const on = phase === "recording" || phase === "paused";

  return (
    <Modal open={open} onClose={close} title={L("Record your voice", "আপনার কণ্ঠ রেকর্ড করুন")} wide>
      {phase === "review" && take ? (
        <div className="space-y-6 py-4">
          <VoiceStrip load={load} envelope={take.envelope} duration={take.buffer.duration} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button icon={RotateCcw} onClick={start}>
              {L("Record again", "আবার রেকর্ড করুন")}
            </Button>
            <Button
              tone="primary"
              onClick={() => {
                onDone(take.blob, L("Voice recording", "কণ্ঠ রেকর্ডিং"));
                close();
              }}
            >
              {L("Use this take", "এটিই ব্যবহার করুন")}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="relative">
            <div ref={prompter} className="h-[42vh] overflow-y-auto rounded-[4px_4px_20px_20px] bg-ink-deep px-6 py-[16vh] text-center leading-[1.6] font-medium whitespace-pre-wrap" style={{ fontSize: size }}>
              {script.trim() || <span className="text-base font-normal text-moss">{L("Your script will scroll here while you record. Close this and add one first, or just speak freely.", "রেকর্ডের সময় আপনার স্ক্রিপ্ট এখানে স্ক্রল হবে। আগে স্ক্রিপ্ট দিয়ে আসুন, অথবা নিজের মতো বলুন।")}</span>}
            </div>
            {phase === "count" ? (
              <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-ink-deep/80">
                <span key={count} className="big animate-[drop-in_.5s_var(--ease-spring)] text-[190px] text-lime">{N(count)}</span>
              </div>
            ) : null}
          </div>
          <canvas ref={wave} className="mt-4 h-14 w-full" aria-label={L("Microphone level", "মাইক্রোফোনের মাত্রা")} />
          {error ? <p role="alert" className="mt-3 rounded-[4px_4px_14px_14px] bg-coral px-4 py-3 text-ink">{error}</p> : null}
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
            <div className="flex items-center gap-2">
              {on ? (
                <>
                  <Button tone="primary" icon={Square} onClick={() => rig.current?.rec.stop()}>
                    {L("Finish", "শেষ করুন")}
                  </Button>
                  <Button icon={phase === "paused" ? Play : Pause} onClick={phase === "paused" ? resume : pause}>
                    {phase === "paused" ? L("Continue", "চালিয়ে যান") : L("Pause", "থামান")}
                  </Button>
                </>
              ) : (
                <Button tone="primary" size="lg" icon={Mic} busy={phase === "asking" || phase === "working" || phase === "count"} onClick={start}>
                  {L("Start recording", "রেকর্ড শুরু করুন")}
                </Button>
              )}
              <span className="ml-2 font-mono text-lg tabular-nums" aria-live="off">
                {phase === "recording" ? <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-coral" /> : null}
                {N(clock(elapsed))}
              </span>
            </div>
            <div className="ml-auto grid w-full max-w-md grid-cols-2 gap-5">
              <Slider label={L("Scroll speed", "স্ক্রলের গতি")} value={speed} onChange={setSpeed} />
              <Slider label={L("Text size", "লেখার আকার")} value={size} min={18} max={56} step={2} onChange={setSize} format={(v) => (lang === "bn" ? N(v) : `${v} px`)} />
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
