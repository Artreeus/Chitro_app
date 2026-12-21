import {
  AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NeutralToneMapping, PMREMGenerator, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, ShadowMaterial, SphereGeometry, VSMShadowMap, WebGLRenderer,
  BackSide, DoubleSide, FrontSide, type Camera, type Material, type Texture,
} from "three";
import type { FontSpec, ThemeConfig } from "../../themes/types";
import { drawIcon } from "../icons";
import { clamp, ease, mix, rnd, type Ctx } from "../math";
import { fontEpoch } from "../fonts";
import { setFont } from "../text";
import { inflate, type Shape } from "./inflate";
import type { World } from "./tools";
import { buildWorld } from "./worlds";
import type { Finish, SolidEnter, SolidType, WorldKind } from "./kinds";

/** Size at which words and icons are traced, in pixels. Large enough for a full-height poster word. */
const EM = 116;
const FOV = 26;

interface Traced {
  geometry: BufferGeometry;
  /** Where the pen started, inside the traced picture. */
  ox: number;
  oy: number;
  top: number;
  depth: number;
  used: number;
}
export interface SolidWord {
  text: string;
  /** Left edge and baseline on the 1080 canvas. */
  x: number;
  by: number;
  w: number;
  index: number;
  line: number;
  accent: boolean;
  /** Seconds since this word should have arrived. */
  since: number;
}
export interface Look {
  x: number;
  y: number;
}
export interface SolidShot {
  W: number;
  H: number;
  t: number;
  /** Where a viewer points, from -1 to 1. */
  look?: Look;
  power: number;
}

const SHAPES: Record<Finish, Shape> = {
  puffy: { profile: "puffy", depth: 2, round: 0.92 },
  chrome: { profile: "puffy", depth: 3, round: 0.8 },
  clay: { profile: "bevel", depth: 15, round: 5.5 },
  block: { profile: "bevel", depth: 24, round: 1.6 },
  gold: { profile: "bevel", depth: 13, round: 4 },
  neon: { profile: "bevel", depth: 20, round: 2.4 },
  paper: { profile: "bevel", depth: 7, round: 1.2 },
  jelly: { profile: "puffy", depth: 7, round: 0.86 },
};

export class SolidEngine {
  alive = true;
  private gl: WebGLRenderer;
  private pmrem: PMREMGenerator;
  private traced = new Map<string, Traced>();
  private worlds = new Map<string, World>();
  private envs = new Map<string, Texture>();
  private paints = new Map<string, [Material, Material]>();
  private room = new Scene();
  private cam = new PerspectiveCamera(FOV, 1, 10, 20000);
  private block = new Group();
  private key = new DirectionalLight("#ffffff", 2.6);
  private catcher: Mesh<PlaneGeometry, ShadowMaterial>;
  private epoch = -1;
  /** While this is a list, scenes are not drawn. Their shaders are only ordered, and it holds the promises. */
  private orders: Promise<unknown>[] | null = null;

  constructor() {
    this.gl = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    this.gl.setPixelRatio(1);
    this.gl.setSize(64, 64, false);
    this.gl.outputColorSpace = SRGBColorSpace;
    this.gl.toneMapping = NeutralToneMapping;
    this.gl.toneMappingExposure = 1;
    // Asking after errors makes the page wait for every shader.
    this.gl.debug.checkShaderErrors = false;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = VSMShadowMap;
    this.gl.setClearColor(0x000000, 0);
    this.pmrem = new PMREMGenerator(this.gl);
    this.gl.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.alive = false;
    });
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.radius = 9;
    this.key.shadow.blurSamples = 14;
    this.key.shadow.bias = -0.0006;
    this.catcher = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.3, transparent: true }));
    this.catcher.receiveShadow = true;
    this.room.add(this.block, this.key, this.key.target, new HemisphereLight("#ffffff", "#8a7f90", 0.7), new AmbientLight("#ffffff", 0.25), this.catcher);
  }

  /* ---------------------------------------------------------- pictures */

  /** Draws a 3D scene straight into a rectangle of the 2D frame, at that frame's own resolution. */
  private blit(ctx: Ctx, scene: Scene, cam: Camera, x: number, y: number, w: number, h: number): void {
    if (this.orders) {
      this.orders.push(this.gl.compileAsync(scene, cam));
      return;
    }
    const m = ctx.getTransform();
    const s = Math.max(0.02, Math.hypot(m.a, m.b));
    const pw = Math.min(2160, Math.max(2, Math.round(w * s)));
    const ph = Math.min(2160, Math.max(2, Math.round(h * s)));
    const el = this.gl.domElement;
    if (el.width < pw + 4 || el.height < ph + 4) this.gl.setSize(Math.max(el.width, pw + 4), Math.max(el.height, ph + 4), false);
    this.gl.setScissorTest(true);
    this.gl.setViewport(0, 0, pw, ph);
    // Wiped a little wider than drawn, so an earlier picture cannot bleed in along the edge.
    this.gl.setScissor(0, 0, pw + 4, ph + 4);
    this.gl.clear();
    this.gl.setScissor(0, 0, pw, ph);
    this.gl.render(scene, cam);
    ctx.drawImage(el, 0, el.height - ph, pw, ph, x, y, w, h);
  }

  /**
   * Has the graphics chip prepare everything a theme draws with, in the background. Without this the
   * first frame of a theme does it on the spot, and the whole page stands still for a second or two.
   */
  async warm(theme: ThemeConfig): Promise<void> {
    const ctx = document.createElement("canvas").getContext("2d")!;
    const shot: SolidShot = { W: 1080, H: 1920, t: 2, power: 1 };
    const type = theme.type.solid;
    const orders: Promise<unknown>[] = (this.orders = []);
    try {
      for (const l of theme.background.layers) if (l.world) this.world(ctx, l.world, l.colors ?? [], { ...shot, k: 0 });
      if (type) this.words(ctx, [{ text: "o", x: 400, by: 900, w: 80, index: 0, line: 0, accent: false, since: 3 }], theme.type.display, 120, 140, type, { text: theme.palette.text, accent: theme.palette.accent }, shot);
    } finally {
      this.orders = null;
    }
    await Promise.all(orders);
  }

  /* ------------------------------------------------------------ worlds */

  world(ctx: Ctx, kind: WorldKind, colors: string[], shot: SolidShot & { k: number }): void {
    const id = `${kind}|${colors.join()}`;
    let w = this.worlds.get(id);
    if (!w) {
      w = buildWorld(kind, colors, (lights, base) => this.env(lights, base), (name) => this.shape(name));
      if (this.worlds.size >= 10) {
        const [oldest, gone] = this.worlds.entries().next().value!;
        gone.dispose();
        this.worlds.delete(oldest);
      }
    } else this.worlds.delete(id);
    this.worlds.set(id, w);
    w.update(shot);
    this.blit(ctx, w.scene, w.camera, 0, 0, shot.W, shot.H);
  }

  /** Reflections: a dark or light room with softboxes, painted from a short list of lights. */
  private env(lights: [number, number, number, number, string, number][], base: [string, string], horizon = 0): Texture {
    const id = JSON.stringify([lights, base, horizon]);
    const known = this.envs.get(id);
    if (known) return known;
    const s = new Scene();
    const dome = new SphereGeometry(50, 48, 64);
    const tint = new Float32Array(dome.attributes.position.count * 3);
    const [top, bottom] = base.map((c) => new Color(c));
    for (let i = 0; i < dome.attributes.position.count; i++) new Color().lerpColors(bottom, top, clamp(dome.attributes.position.getY(i) / (horizon || 70) + 0.5)).toArray(tint, i * 3);
    dome.setAttribute("color", new BufferAttribute(tint, 3));
    s.add(new Mesh(dome, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));
    for (const [ax, ay, w, h, color, power] of lights) {
      const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
      m.position.setFromSphericalCoords(30, Math.PI / 2 - ay, ax);
      m.lookAt(0, 0, 0);
      s.add(m);
    }
    const tex = this.pmrem.fromScene(s, 0.012).texture;
    this.envs.set(id, tex);
    return tex;
  }

  /* ----------------------------------------------------------- tracing */

  private trace(id: string, shape: Shape, w: number, h: number, ox: number, oy: number, paint: (c: Ctx) => void): Traced {
    const known = this.traced.get(id);
    if (known) {
      known.used = performance.now();
      return known;
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext("2d", { willReadFrequently: true })!;
    c.translate(ox, oy);
    c.fillStyle = "#000000";
    c.strokeStyle = "#000000";
    paint(c);
    const { data } = c.getImageData(0, 0, w, h);
    const a = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = data[i * 4 + 3] / 255;
    const s = inflate({ w, h, a }, shape);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(s.position, 3));
    geometry.setAttribute("normal", new BufferAttribute(s.normal, 3));
    geometry.setIndex(new BufferAttribute(s.index, 1));
    geometry.addGroup(0, s.sides, 0);
    geometry.addGroup(s.sides, s.index.length - s.sides, 1);
    geometry.computeBoundingSphere();
    geometry.userData.shared = true;
    const made: Traced = { geometry, ox, oy, top: s.top, depth: shape.depth, used: performance.now() };
    if (this.traced.size > 260) {
      const old = [...this.traced.entries()].sort((p, q) => p[1].used - q[1].used).slice(0, 60);
      for (const [k, v] of old) {
        v.geometry.dispose();
        this.traced.delete(k);
      }
    }
    this.traced.set(id, made);
    return made;
  }

  private word(text: string, spec: FontSpec, finish: Finish): Traced {
    if (this.epoch !== fontEpoch()) {
      // A font that arrived late changes the ink, so words traced with the stand-in are thrown away.
      for (const [k, v] of this.traced) {
        if (!k.startsWith("w|")) continue;
        v.geometry.dispose();
        this.traced.delete(k);
      }
      this.epoch = fontEpoch();
    }
    const id = `w|${text}|${spec.latin}|${spec.latinWeight}|${spec.bengaliWeight}|${spec.tracking}|${finish}`;
    const known = this.traced.get(id);
    if (known) {
      known.used = performance.now();
      return known;
    }
    const c = document.createElement("canvas").getContext("2d")!;
    setFont(c, text, spec, EM);
    const m = c.measureText(text);
    const pad = 6;
    const left = Math.ceil(Math.max(0, m.actualBoundingBoxLeft)) + pad;
    const up = Math.ceil(Math.max(m.actualBoundingBoxAscent, 1)) + pad;
    const w = left + Math.ceil(Math.max(m.width, m.actualBoundingBoxRight)) + pad;
    const h = up + Math.ceil(Math.max(m.actualBoundingBoxDescent, 0)) + pad;
    return this.trace(id, SHAPES[finish], Math.min(2400, w), Math.min(420, h), left, up, (p) => {
      p.textAlign = "left";
      p.textBaseline = "alphabetic";
      setFont(p, text, spec, EM);
      p.fillText(text, 0, 0);
    });
  }

  /** Simple filled shapes for the worlds: balloons, stars and hearts. */
  shape(name: "star" | "heart" | "moon" | "cloud" | "bolt" | "petal"): BufferGeometry {
    return this.trace(`s|${name}`, { profile: name === "petal" ? "bevel" : "puffy", depth: name === "petal" ? 5 : 0, round: name === "petal" ? 5 : 0.85 }, 120, 120, 60, 60, (c) => {
      c.beginPath();
      if (name === "star") {
        for (let i = 0; i < 10; i++) c.lineTo(Math.sin((i * Math.PI) / 5) * (i % 2 ? 24 : 46), -Math.cos((i * Math.PI) / 5) * (i % 2 ? 24 : 46));
        c.closePath();
        c.lineJoin = "round";
        c.lineWidth = 16;
        c.stroke();
      } else if (name === "heart") {
        c.moveTo(0, 44);
        c.bezierCurveTo(-74, -2, -50, -52, -20, -46);
        c.bezierCurveTo(-8, -43, 0, -32, 0, -26);
        c.bezierCurveTo(0, -32, 8, -43, 20, -46);
        c.bezierCurveTo(50, -52, 74, -2, 0, 44);
      } else if (name === "moon") {
        c.arc(0, 0, 48, 0.55, Math.PI * 2 - 1.1);
        c.arc(22, -14, 36, Math.PI * 2 - 1.35, 0.95, true);
      } else if (name === "bolt") {
        for (const [x, y] of [[10, -52], [-34, 8], [-6, 8], [-12, 52], [34, -12], [6, -12]]) c.lineTo(x, y);
        c.closePath();
        c.lineJoin = "round";
        c.lineWidth = 8;
        c.stroke();
      } else if (name === "petal") {
        c.moveTo(0, 54);
        c.bezierCurveTo(-34, 22, -26, -30, 0, -54);
        c.bezierCurveTo(26, -30, 34, 22, 0, 54);
      } else {
        for (const [x, y, r] of [[-28, 10, 22], [0, -8, 30], [28, 8, 24], [0, 16, 22]]) {
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, Math.PI * 2);
        }
      }
      c.fill();
    }).geometry;
  }

  /* ---------------------------------------------------------- finishes */

  private finish(kind: Finish, color: string, side: string, env: Texture): [Material, Material] {
    const id = `${kind}|${color}|${side}|${env.uuid}`;
    const known = this.paints.get(id);
    if (known) return known;
    const base = { envMap: env, side: DoubleSide };
    const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial({ ...base, ...o });
    const phy = (o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => new MeshPhysicalMaterial({ ...base, ...o });
    let made: [Material, Material];
    if (kind === "puffy") {
      const m = phy({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.85 });
      made = [m, m];
    } else if (kind === "chrome") {
      const m = phy({ color, metalness: 1, roughness: 0.05, envMapIntensity: 1.25 });
      made = [m, m];
    } else if (kind === "jelly") {
      // Light seems to come through: it glows a little by itself, and what is behind it stays faintly visible.
      const m = phy({ color, roughness: 0.16, transparent: true, opacity: 0.93, clearcoat: 1, clearcoatRoughness: 0.02, emissive: color, emissiveIntensity: 0.3, envMapIntensity: 0.9, side: FrontSide });
      made = [m, m];
    } else if (kind === "gold") made = [std({ color, metalness: 1, roughness: 0.2, envMapIntensity: 1.35 }), std({ color: side, metalness: 1, roughness: 0.34, envMapIntensity: 1 })];
    else if (kind === "neon") made = [std({ color: "#000000", emissive: color, emissiveIntensity: 1, roughness: 1 }), std({ color: side, emissive: side, emissiveIntensity: 0.35, roughness: 0.4, envMapIntensity: 0.6 })];
    else if (kind === "block") made = [std({ color, roughness: 0.75, envMapIntensity: 0.5 }), std({ color: side, roughness: 0.85, envMapIntensity: 0.3 })];
    else made = [std({ color, roughness: 0.92, envMapIntensity: 0.55 }), std({ color: side, roughness: 0.95, envMapIntensity: 0.45 })];
    if (this.paints.size > 120) {
      for (const pair of this.paints.values()) pair.forEach((m) => m.dispose());
      this.paints.clear();
    }
    this.paints.set(id, made);
    return made;
  }

  private roomFor(type: SolidType): Texture {
    const f = type.finish;
    if (f === "chrome") return this.env([[0.2, 0.9, 34, 9, "#ffffff", 7], [-1.5, 0.15, 9, 46, "#ffffff", 5], [1.4, 0, 7, 46, type.glow ?? "#ffffff", 5], [0, -0.75, 46, 7, type.glow ?? "#ff8a3c", 3]], [type.sky?.[0] ?? "#eef1f8", type.sky?.[1] ?? "#0c0c10"], 9);
    if (f === "gold") return this.env([[0.3, 1, 30, 10, "#fff4dc", 9], [-1.4, 0.2, 8, 40, "#fff0cf", 6], [1.5, 0.1, 6, 40, "#ffd89a", 4], [0, -0.7, 40, 7, "#ffb35a", 2]], ["#ffe2a6", "#5c3410"], 26);
    if (f === "neon") return this.env([[0, 1, 30, 8, "#ffffff", 3]], ["#1a1030", "#05030c"]);
    // Dark around the lamps, so that they show as clear, bright spots on the wet surface.
    if (f === "jelly") return this.env([[0.4, 0.95, 22, 9, "#ffffff", 13], [-1.3, 0.3, 6, 26, "#ffffff", 7], [1.6, 0, 5, 24, "#ffffff", 4]], ["#6b8f92", "#1d2c30"]);
    return this.env([[0.5, 1, 26, 16, "#ffffff", 5], [-1.6, 0.3, 14, 30, "#ffffff", 2.6], [1.9, 0.1, 10, 26, "#ffffff", 1.4]], ["#ffffff", "#a99fb2"]);
  }

  /* -------------------------------------------------------------- type */

  /** The camera sees the z = 0 plane exactly as the 2D canvas does, so layouts need no changes. */
  private aim({ W, H }: SolidShot, x: number, y: number, w: number, h: number): void {
    this.cam.aspect = W / H;
    this.cam.position.set(W / 2, -H / 2, H / 2 / Math.tan((FOV * Math.PI) / 360));
    this.cam.far = this.cam.position.z * 3;
    this.cam.setViewOffset(W, H, x, y, w, h);
    this.cam.updateMatrixWorld();
  }

  private light(type: SolidType, cx: number, cy: number, w: number, h: number, back: number): void {
    const r = Math.max(w, h) * 0.75 + 160;
    this.key.color.set(type.finish === "gold" ? "#ffe9c4" : "#ffffff");
    this.key.intensity = type.finish === "chrome" ? 1.2 : type.finish === "jelly" ? 1.5 : type.finish === "clay" || type.finish === "paper" || type.finish === "block" ? 2.9 : 2.2;
    this.key.target.position.set(cx, cy, 0);
    this.key.position.set(cx - r * 0.55, cy + r * 0.95, r * 1.7);
    const c = this.key.shadow.camera;
    c.left = -r;
    c.right = r;
    c.top = r;
    c.bottom = -r;
    c.near = 10;
    c.far = r * 4.5;
    c.updateProjectionMatrix();
    this.catcher.visible = type.shadow > 0;
    this.catcher.material.opacity = type.shadow;
    this.catcher.material.color.set(type.shade);
    // The sheet that catches the shadow stays inside the light's view, or its border would show as a line.
    this.catcher.position.set(cx + back * 0.32, cy - back * 0.56, -back);
    this.catcher.scale.set(r * 1.66, r * 1.66, 1);
  }

  /** Words of one block of text, as solid letters, with their shadow on whatever is behind them. */
  words(ctx: Ctx, list: SolidWord[], spec: FontSpec, size: number, lh: number, type: SolidType, colors: { text: string; accent: string }, shot: SolidShot): void {
    if (!list.length) return;
    const env = this.roomFor(type);
    this.room.environment = null;
    const s = size / EM;
    const x0 = Math.min(...list.map((w) => w.x));
    const x1 = Math.max(...list.map((w) => w.x + w.w));
    const y0 = Math.min(...list.map((w) => w.by)) - size;
    const y1 = Math.max(...list.map((w) => w.by)) + size * 0.35;
    const cx = (x0 + x1) / 2;
    const cy = -(y0 + y1) / 2;
    const { t, power, look } = shot;
    this.block.clear();
    this.block.position.set(cx, cy, 0);
    const reach = Math.min(1, 520 / Math.max(260, x1 - x0));
    this.block.rotation.set(0.05 + Math.cos(t * 0.62) * 0.05 * power - (look?.y ?? 0) * 0.32, Math.sin(t * 0.8) * 0.17 * power * reach + (look?.x ?? 0) * 0.5, 0);
    const still = list.every((w) => w.since > 1.5);
    let back = 0;
    for (const w of list) {
      if (w.since <= 0) continue;
      const g = this.word(w.text, spec, type.finish);
      const face = w.accent ? colors.accent : colors.text;
      const mesh = new Mesh(g.geometry, this.finish(type.finish, face, type.side ?? mix(face, type.shade, type.finish === "block" ? 0.45 : 0.3), env));
      mesh.castShadow = true;
      mesh.receiveShadow = type.finish !== "chrome";
      const pivot = new Group();
      const mid = w.x + w.w / 2;
      const high = -(w.by - size * 0.34);
      mesh.scale.setScalar(s);
      mesh.position.set(w.x - g.ox * s - mid, -w.by + g.oy * s - high, -g.top * s);
      pivot.position.set(mid - cx, high - cy, 0);
      pivot.add(mesh);
      enter(type.enter, pivot, w.since, w.index, size, shot);
      // A slow wave runs through the words, so a settled title still feels like an object.
      pivot.rotation.y += Math.sin(t * 1.25 - w.index * 0.55) * 0.075 * power;
      pivot.position.z += Math.sin(t * 1.1 - w.index * 0.7) * size * 0.035 * power;
      this.block.add(pivot);
      back = Math.max(back, (g.depth + g.top) * s);
    }
    this.light(type, cx, cy, x1 - x0, y1 - y0, back + size * type.lift);
    // While words fly in they can be anywhere. Once settled, only their own area is drawn.
    const m = ctx.getTransform();
    const px = Math.max(0.02, Math.hypot(m.a, m.b));
    const snap = (v: number, up: boolean) => (up ? Math.ceil(v * px) : Math.floor(v * px)) / px;
    const top = still ? snap(clamp(y0 - lh * 0.7, 0, shot.H), false) : 0;
    const end = still ? snap(clamp(y1 + lh * 1.1, 0, shot.H), true) : shot.H;
    if (end - top < 4) return;
    this.aim(shot, 0, top, shot.W, end - top);
    this.blit(ctx, this.room, this.cam, 0, top, shot.W, end - top);
    this.block.clear();
  }

  /** Any icon as a solid object. */
  icon(ctx: Ctx, name: string, cx: number, cy: number, size: number, type: SolidType, color: string, since: number, shot: SolidShot): void {
    if (since <= 0) return;
    const finish: Finish = type.finish;
    const g = this.trace(`i|${name}|${finish}`, { ...SHAPES[finish], depth: SHAPES[finish].depth * 0.8, round: finish === "puffy" ? 1 : SHAPES[finish].round }, 132, 132, 66, 66, (c) => drawIcon(c, name, 0, 0, 104, { color: "#000000", stroke: 3.7, draw: 1 }));
    const s = (size / 104) * 0.94;
    const env = this.roomFor(type);
    this.block.clear();
    this.block.position.set(cx, -cy, 0);
    const spin = ease.outBack(clamp(since / 0.9));
    const { t, power, look } = shot;
    this.block.rotation.set(0.08 + Math.cos(t * 0.9) * 0.1 * power - (look?.y ?? 0) * 0.5, (1 - spin) * -3.4 + Math.sin(t * 1.1) * 0.42 * power + (look?.x ?? 0) * 0.8, Math.sin(t * 0.7) * 0.05 * power);
    this.block.scale.setScalar(Math.max(0.001, 0.2 + 0.8 * spin));
    const mesh = new Mesh(g.geometry, this.finish(finish, color, type.side ?? mix(color, type.shade, 0.3), env));
    mesh.castShadow = true;
    mesh.scale.setScalar(s);
    mesh.position.set(-g.ox * s, g.oy * s, (g.depth * s) / 2);
    this.block.add(mesh);
    this.light(type, cx, -cy, size, size, size * (0.3 + type.lift));
    const r = size * 1.25;
    const m = ctx.getTransform();
    const px = Math.max(0.02, Math.hypot(m.a, m.b));
    const x = Math.floor((cx - r) * px) / px;
    const y = Math.floor((cy - r) * px) / px;
    const side = Math.ceil(r * 2 * px) / px;
    this.aim(shot, x, y, side, side);
    this.blit(ctx, this.room, this.cam, x, y, side, side);
    this.block.clear();
    this.block.scale.setScalar(1);
  }
}

/** How a word arrives in space. Each one ends exactly at rest. */
function enter(kind: SolidEnter, o: Group, since: number, i: number, size: number, { W, H }: SolidShot): void {
  const p = (d: number) => clamp(since / d);
  const flip = i % 2 ? 1 : -1;
  if (kind === "inflate") {
    const q = p(1);
    const s = Math.max(0.001, ease.spring(q));
    o.scale.set(s * (1 + 0.12 * Math.sin(q * 9) * (1 - q)), s * (1 - 0.12 * Math.sin(q * 9) * (1 - q)), Math.max(0.001, ease.outCubic(q)));
    o.rotation.z = (1 - ease.outCubic(q)) * 0.4 * flip;
  } else if (kind === "drop") {
    const q = p(1);
    const e = ease.outBounce(q);
    o.position.y += (1 - e) * (H * 0.42 + size);
    o.rotation.x = (1 - ease.outCubic(q)) * 1.3 * flip;
    o.rotation.z = (1 - e) * 0.35 * flip;
  } else if (kind === "fly") {
    const e = ease.outExpo(p(1.15));
    o.position.z += (1 - e) * H * 1.7;
    o.position.x += (1 - e) * W * 0.24 * flip;
    o.rotation.y = (1 - e) * 1.5 * flip;
    o.rotation.z = (1 - e) * 0.5 * -flip;
  } else if (kind === "rise") {
    const e = ease.outExpo(p(1));
    o.position.y -= (1 - e) * size * 1.6;
    o.position.z -= (1 - e) * size * 4;
    o.rotation.x = -(1 - e) * 1.55;
    if (since < 0.05) o.scale.setScalar(0.001);
  } else if (kind === "spin") {
    const e = ease.outBack(p(1.05));
    o.rotation.y = (1 - e) * Math.PI * 1.1 * flip;
    o.scale.setScalar(Math.max(0.001, 0.3 + 0.7 * ease.outCubic(p(0.6))));
    o.position.z -= (1 - ease.outCubic(p(0.8))) * size * 3;
  } else {
    // stack: words slam down flat, one on top of the other
    const e = ease.outExpo(p(0.6));
    o.position.z += (1 - e) * H * 0.8;
    o.rotation.x = (1 - e) * -0.9;
    o.position.y += rnd(5, i) * 2 * (1 - e) * size;
  }
}
