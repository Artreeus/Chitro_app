import { describe, expect, it } from "vitest";
import { inflate, type Ink } from "@/lib/renderer/solid/inflate";

/** Ink with a soft, one pixel wide edge, like the browser draws it. */
const ink = (w: number, h: number, dist: (x: number, y: number) => number): Ink => {
  const a = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) a[y * w + x] = Math.min(1, Math.max(0, dist(x, y) + 0.5));
  return { w, h, a };
};
const bar = ink(140, 44, (x, y) => Math.min(12 - Math.abs(y - 22), 58 - Math.abs(x - 70)));
const ringShape = ink(80, 80, (x, y) => 9 - Math.abs(Math.hypot(x - 40, y - 40) - 24));

describe("flat shapes become solid", () => {
  it("blows a bar up into a half circle", () => {
    const s = inflate(bar, { profile: "puffy", depth: 0, round: 1 });
    expect(s.top).toBeGreaterThan(11);
    expect(s.top).toBeLessThan(13);
  });
  it("gives a flat face with a rounded edge", () => {
    const s = inflate(bar, { profile: "bevel", depth: 10, round: 4 });
    expect(s.top).toBeCloseTo(4, 1);
    let flat = 0;
    for (let i = 0; i < s.position.length; i += 3) if (s.position[i + 2] > 3.98 && s.normal[i + 2] > 0.99) flat++;
    expect(flat).toBeGreaterThan(700);
  });
  it.each([["bar", bar], ["ring", ringShape]] as const)("makes a closed %s with every face turned outwards", (_n, shape) => {
    for (const profile of ["puffy", "bevel"] as const) {
      const s = inflate(shape, { profile, depth: 8, round: profile === "puffy" ? 1 : 4 });
      let wrong = 0;
      const seen = new Map<string, number>();
      const at = (v: number) => [s.position[v * 3], s.position[v * 3 + 1], s.position[v * 3 + 2]];
      const name = (v: number) => at(v).map((c) => c.toFixed(3)).join();
      for (let t = 0; t < s.index.length; t += 3) {
        const v = [s.index[t], s.index[t + 1], s.index[t + 2]];
        const [p, q, r] = v.map(at);
        const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
        const c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        const nrm = v.reduce((m, k) => m + s.normal[k * 3] * c[0] + s.normal[k * 3 + 1] * c[1] + s.normal[k * 3 + 2] * c[2], 0);
        if (nrm < -1e-3) wrong++;
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) {
          const [a, b] = [name(v[i]), name(v[j])];
          if (a === b) continue;
          seen.set(`${a}|${b}`, (seen.get(`${a}|${b}`) ?? 0) + 1);
        }
      }
      expect(wrong).toBe(0);
      // Closed: every edge is walked once in each direction.
      let open = 0;
      for (const [k, c] of seen) {
        const [a, b] = k.split("|");
        if ((seen.get(`${b}|${a}`) ?? 0) !== c) open++;
      }
      expect(open).toBe(0);
    }
  });
  it("never makes a broken number, even from an empty shape", () => {
    const none = inflate(ink(20, 20, () => -5), { profile: "puffy", depth: 4, round: 1 });
    expect(none.index.length).toBe(0);
    for (const s of [inflate(ringShape, { profile: "puffy", depth: 3, round: 1 })]) {
      expect(s.position.every(Number.isFinite)).toBe(true);
      expect(s.normal.every(Number.isFinite)).toBe(true);
    }
  });
});
