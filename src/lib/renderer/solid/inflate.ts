/**
 * Turns a flat shape into a solid one.
 *
 * The browser first draws the word itself, so Bangla joins, conjuncts and vowel signs are already
 * right. The ink is then treated like a sheet of rubber pinned at its outline and blown up: we solve
 * for the height of that sheet (Poisson's equation), which gives a surface with no creases or steps.
 * The same solution also tells how far every point is from the edge, which makes bevels.
 */
export interface Ink {
  w: number;
  h: number;
  /** Coverage from 0 to 1, row by row. */
  a: Float32Array;
}
export interface Shape {
  /** "puffy" blows the shape up like a balloon. "bevel" keeps a flat face with a rounded edge. */
  profile: "puffy" | "bevel";
  /** Thickness of the straight sides, in grid units. */
  depth: number;
  /** Puffy: how fat, 1 being a full half circle. Bevel: radius of the rounded edge, in grid units. */
  round: number;
}
export interface Solid {
  position: Float32Array;
  normal: Float32Array;
  index: Uint32Array;
  /** Where the triangles of the sides begin. Faces come first. */
  sides: number;
  /** Highest point of the front face. */
  top: number;
}

const ISO = 0.5;

export function inflate({ w, h, a }: Ink, { profile, depth, round }: Shape): Solid {
  const n = w * h;
  const inside = new Uint8Array(n);
  const cells: number[] = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (a[i] >= ISO) {
        inside[i] = 1;
        cells.push(i);
      }
    }
  const m = cells.length;

  // Distance to the outline on each side, in fractions of a grid step. The outline runs between
  // grid points, so using these instead of whole steps keeps the edge free of stairs.
  const near = new Float32Array(m * 4).fill(1);
  const steps = [-1, 1, -w, w];
  for (let c = 0; c < m; c++)
    for (let d = 0; d < 4; d++) {
      const j = cells[c] + steps[d];
      if (!inside[j]) near[c * 4 + d] = Math.min(1, Math.max(0.12, (a[cells[c]] - ISO) / Math.max(1e-4, a[cells[c]] - a[j])));
    }

  // How much each neighbour counts. It never changes, so it is worked out once and not in every sweep.
  const pull = new Float64Array(m * 5);
  for (let c = 0; c < m; c++) {
    const l = near[c * 4], r = near[c * 4 + 1], t = near[c * 4 + 2], b = near[c * 4 + 3];
    const px = l * r * (l + r), py = t * b * (t + b);
    const own = 1 / (2 / (l * r) + 2 / (t * b));
    pull.set([((2 * r) / px) * own, ((2 * l) / px) * own, ((2 * b) / py) * own, ((2 * t) / py) * own, own], c * 5);
  }

  const u = new Float32Array(n);
  const sweeps = 70;
  for (let s = 0; s < sweeps; s++) {
    const over = s < 4 ? 1 : 1.72;
    for (let q = 0; q < m; q++) {
      const c = s % 2 ? m - 1 - q : q;
      const i = cells[c];
      const k = c * 5;
      const old = u[i];
      const next = pull[k] * u[i - 1] + pull[k + 1] * u[i + 1] + pull[k + 2] * u[i - w] + pull[k + 3] * u[i + w] + pull[k + 4];
      const now = old + (next - old) * over;
      u[i] = now < 0 ? 0 : now;
    }
  }

  const position: number[] = [];
  const normal: number[] = [];
  const face: number[] = [];
  const wall: number[] = [];
  const nodeAt = new Int32Array(n).fill(-1);
  let top = 0;
  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    const len = Math.hypot(nx, ny, nz) || 1;
    position.push(x, -y, z);
    normal.push(nx / len, -ny / len, nz / len);
    return position.length / 3 - 1;
  };

  for (let c = 0; c < m; c++) {
    const i = cells[c];
    const l = near[c * 4], r = near[c * 4 + 1], t = near[c * 4 + 2], b = near[c * 4 + 3];
    // Slope of the sheet, allowing for the uneven steps beside the outline.
    const gx = (u[i + 1] * l * l - u[i - 1] * r * r + u[i] * (r * r - l * l)) / (l * r * (l + r));
    const gy = (u[i + w] * t * t - u[i - w] * b * b + u[i] * (b * b - t * t)) / (t * b * (t + b));
    let z: number;
    let sx: number;
    let sy: number;
    if (profile === "puffy") {
      const root = Math.sqrt(2 * u[i]);
      z = round * root;
      const k = round / Math.max(0.35, root);
      sx = gx * k;
      sy = gy * k;
    } else {
      const g = Math.hypot(gx, gy);
      const d = Math.min(1, (Math.sqrt(2 * u[i] + g * g) - g) / round);
      const q = 1 - d;
      z = round * Math.sqrt(Math.max(0, 1 - q * q));
      const slope = d >= 1 ? 0 : q / Math.max(0.2, Math.sqrt(1 - q * q));
      sx = g > 1e-5 ? (gx / g) * slope : 0;
      sy = g > 1e-5 ? (gy / g) * slope : 0;
    }
    if (z > top) top = z;
    nodeAt[i] = push(i % w, Math.floor(i / w), z, -sx, -sy, 1);
  }

  // Outline points. Their normal lies flat, pointing away from the ink.
  const slopeAt = (i: number): [number, number] => {
    const x = i % w, y = Math.floor(i / w);
    const at = (xx: number, yy: number) => a[Math.min(h - 1, Math.max(0, yy)) * w + Math.min(w - 1, Math.max(0, xx))];
    return [
      at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1),
      at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1),
    ];
  };
  const edges = new Map<number, [number, number, number]>();
  const edge = (i: number, j: number): [number, number, number] => {
    const lo = Math.min(i, j);
    const key = lo * 2 + (Math.abs(i - j) === 1 ? 0 : 1);
    const known = edges.get(key);
    if (known) return known;
    const hi = Math.max(i, j);
    const f = Math.min(0.98, Math.max(0.02, (a[lo] - ISO) / (a[lo] - a[hi] || 1)));
    const x = (lo % w) + (hi - lo === 1 ? f : 0);
    const y = Math.floor(lo / w) + (hi - lo === 1 ? 0 : f);
    const g = slopeAt(lo), k = slopeAt(hi);
    const nx = -(g[0] * (1 - f) + k[0] * f), ny = -(g[1] * (1 - f) + k[1] * f);
    const made: [number, number, number] = [push(x, y, 0, nx, ny, 0.02), push(x, y, 0, nx, ny, 0), push(x, y, -depth, nx, ny, 0)];
    edges.set(key, made);
    return made;
  };

  const ring: number[] = [];
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const i = y * w + x;
      const c = [i, i + 1, i + w + 1, i + w];
      const on = inside[c[0]] + inside[c[1]] + inside[c[2]] + inside[c[3]];
      if (!on) continue;
      ring.length = 0;
      let leaving: [number, number, number] | null = null;
      let first: [number, number, number] | null = null;
      const side = (p: [number, number, number], q: [number, number, number]) => wall.push(p[1], q[1], p[2], q[1], q[2], p[2]);
      for (let k = 0; k < 4; k++) {
        const p = c[k], q = c[(k + 1) % 4];
        if (inside[p]) ring.push(nodeAt[p]);
        if (inside[p] === inside[q]) continue;
        const e = edge(p, q);
        ring.push(e[0]);
        if (inside[p]) leaving = e;
        else if (leaving) {
          side(leaving, e);
          leaving = null;
        } else first = e;
      }
      if (leaving && first) side(leaving, first);
      for (let k = 1; k < ring.length - 1; k++) face.push(ring[0], ring[k + 1], ring[k]);
    }

  // The back is the front seen in a mirror.
  const count = position.length / 3;
  const mirror = new Int32Array(count).fill(-1);
  const back: number[] = [];
  for (let k = 0; k < face.length; k += 3) {
    const tri = [face[k], face[k + 2], face[k + 1]].map((v) => {
      if (mirror[v] < 0) {
        mirror[v] = position.length / 3;
        position.push(position[v * 3], position[v * 3 + 1], -depth - position[v * 3 + 2]);
        normal.push(normal[v * 3], normal[v * 3 + 1], -normal[v * 3 + 2]);
      }
      return mirror[v];
    });
    back.push(tri[0], tri[1], tri[2]);
  }

  const index = new Uint32Array(face.length + back.length + wall.length);
  index.set(face, 0);
  index.set(back, face.length);
  index.set(wall, face.length + back.length);
  return { position: new Float32Array(position), normal: new Float32Array(normal), index, sides: face.length + back.length, top };
}
