/** A canvas that draws nothing but is stricter than a browser: it throws where a browser would throw or quietly skip the drawing. */
const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d.,\s%-]+\)|transparent|white|black)$/i;

const num = (name: string, args: unknown[]) => {
  for (const a of args) if (typeof a === "number" && !Number.isFinite(a)) throw new Error(`${name} got ${a}`);
};
const color = (v: unknown) => {
  if (typeof v === "string" && (!COLOR.test(v) || /NaN|undefined/.test(v))) throw new Error(`Not a colour: ${v}`);
};

class FakeGradient {
  addColorStop(o: number, c: string) {
    if (!(o >= 0 && o <= 1)) throw new Error(`Colour stop at ${o}`);
    color(c);
  }
}
class FakePath {
  constructor(d?: string) {
    if (d !== undefined && /NaN|undefined/.test(d)) throw new Error(`Bad path: ${d}`);
  }
}
for (const m of ["moveTo", "lineTo", "arc", "rect", "roundRect", "ellipse", "closePath", "addPath", "bezierCurveTo", "quadraticCurveTo"]) Object.assign(FakePath.prototype, { [m]: (...a: unknown[]) => num(m, a) });

const DEFAULTS = { globalAlpha: 1, fillStyle: "#000000", strokeStyle: "#000000", font: "10px sans-serif", lineWidth: 1, shadowBlur: 0, globalCompositeOperation: "source-over" };

export interface FakeCtx {
  depth: number;
  calls: number;
  texts: string[];
}

export function fakeContext(W: number, H: number): CanvasRenderingContext2D & FakeCtx {
  const state: Record<string, unknown> = { ...DEFAULTS };
  const stack: Record<string, unknown>[] = [];
  const info: FakeCtx = { depth: 0, calls: 0, texts: [] };
  const own: Record<string, unknown> = {
    canvas: { width: W, height: H },
    save: () => (stack.push({ ...state }), info.depth++),
    restore: () => {
      const s = stack.pop();
      if (!s) throw new Error("restore without save");
      info.depth--;
      Object.assign(state, s);
    },
    measureText: (s: string) => {
      const size = Number(/([\d.]+)px/.exec(String(state.font))?.[1] ?? 10);
      // Combining vowel signs take no room of their own, much like real Bangla fonts.
      const w = [...s].filter((c) => !/\p{M}/u.test(c)).length * size * 0.56;
      return { width: w, actualBoundingBoxAscent: size * 0.72, actualBoundingBoxDescent: size * 0.2, fontBoundingBoxAscent: size * 0.95, fontBoundingBoxDescent: size * 0.25, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w };
    },
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    createLinearGradient: (...a: number[]) => (num("createLinearGradient", a), new FakeGradient()),
    createRadialGradient: (...a: number[]) => {
      num("createRadialGradient", a);
      if (a[2] < 0 || a[5] < 0) throw new Error("Negative gradient radius");
      return new FakeGradient();
    },
    createConicGradient: (...a: number[]) => (num("createConicGradient", a), new FakeGradient()),
    createPattern: () => ({ setTransform: () => {} }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    fillText: (s: string, ...a: number[]) => (num("fillText", a), info.texts.push(s)),
    arc: (...a: number[]) => {
      num("arc", a);
      if (a[2] < 0) throw new Error(`arc radius ${a[2]}`);
    },
    ellipse: (...a: number[]) => {
      num("ellipse", a);
      if (a[2] < 0 || a[3] < 0) throw new Error("ellipse radius below zero");
    },
    arcTo: (...a: number[]) => {
      num("arcTo", a);
      if (a[4] < 0) throw new Error("arcTo radius below zero");
    },
  };
  return new Proxy({} as CanvasRenderingContext2D & FakeCtx, {
    get: (_t, k: string) => {
      if (k in info) return info[k as keyof FakeCtx];
      info.calls++;
      if (k in own) return own[k];
      if (k in state) return state[k];
      return (...a: unknown[]) => num(k, a);
    },
    set: (_t, k: string, v) => {
      if (typeof v === "number" && !Number.isFinite(v)) throw new Error(`${k} set to ${v}`);
      if (k === "globalAlpha" && !(v >= 0 && v <= 1)) throw new Error(`globalAlpha set to ${v}`);
      if (k === "lineWidth" && !(v > 0)) throw new Error(`lineWidth set to ${v}`);
      if (k === "fillStyle" || k === "strokeStyle" || k === "shadowColor") color(v);
      state[k] = v;
      return true;
    },
  });
}

export function installCanvas(): void {
  Object.assign(globalThis, {
    Path2D: FakePath,
    OffscreenCanvas: class {
      ctx: CanvasRenderingContext2D;
      constructor(public width: number, public height: number) {
        this.ctx = fakeContext(width, height);
      }
      getContext() {
        return this.ctx;
      }
    },
  });
}
