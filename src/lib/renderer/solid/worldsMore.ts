import {
  AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Fog, Group, HemisphereLight,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, ShaderMaterial, Shape, SphereGeometry, TorusGeometry, Vector3,
  type Material, type Object3D, type PerspectiveCamera, type Scene,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TAU, clamp, ease, lerp, mod, rnd } from "../math";
import { M, P, Q, S, SOFT, Y, Z, nudge, reach, shade, type Shot, type Tools } from "./tools";

/** The newer 3D worlds. Like the first ones, each keeps its liveliest parts away from the words. */

/* -------------------------------------------------------------- helpers */

/** A sky that fills the frame. Light can only be added to a picture that is already there. */
function sky(scene: Scene, stops: [number, string][]): (cam: PerspectiveCamera) => void {
  const g = new PlaneGeometry(2, 2, 1, stops.length - 1);
  const tint = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < stops.length; i++) {
    const c = new Color(stops[i][1]);
    for (const j of [i * 2, i * 2 + 1]) {
      g.attributes.position.setY(j, 1 - stops[i][0] * 2);
      c.toArray(tint, j * 3);
    }
  }
  g.setAttribute("color", new BufferAttribute(tint, 3));
  const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, depthWrite: false }));
  m.renderOrder = -10;
  scene.add(m);
  return (cam) => {
    m.position.set(cam.position.x, cam.position.y, -60);
    const [w, h] = reach(cam, -60);
    m.scale.set(w * 1.5, h * 1.5 * 0.68, 1);
  };
}

/** Brightness for every corner of a shape, for light that fades out towards an edge. */
function fade(g: BufferGeometry, power: (x: number, y: number) => number): BufferAttribute {
  const p = g.attributes.position;
  const out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) out.fill(power(p.getX(i), p.getY(i)), i * 3, i * 3 + 3);
  return new BufferAttribute(out, 3);
}

/** Thin film: clear in the middle, with colours of the rainbow running around the rim. */
const film = () =>
  new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uT: { value: 0 }, uAmp: { value: 0.02 }, uTint: { value: 0.25 } },
    vertexShader: `uniform float uT; uniform float uAmp; varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main(){ vec3 p = position; mat4 I = mat4(1.0);
#ifdef USE_INSTANCING
I = instanceMatrix;
#endif
float seed = I[3].z * 3.0;
p += normal * uAmp * (sin(p.x * 3.0 + uT * 1.4 + seed) + sin(p.y * 4.0 - uT * 1.1 + seed) + sin(p.z * 3.6 + uT * 0.8));
vec4 mv = modelViewMatrix * I * vec4(p, 1.0); vN = normalize(normalMatrix * mat3(I) * normal); vV = normalize(-mv.xyz); vP = position + seed; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT; uniform float uTint; varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main(){ vec3 n = normalize(vN); vec3 v = normalize(vV); float f = 1.0 - max(dot(n, v), 0.0);
float rim = pow(f, 2.3); float at = f * 1.5 + n.y * 0.42 + sin(vP.x * 2.1 + uT * 0.6) * 0.16 + uT * 0.05;
vec3 c = 0.5 + 0.5 * cos(6.2831 * (at + vec3(0.0, 0.33, 0.67))); c = mix(c * c, vec3(1.0), uTint);
vec3 r = reflect(-v, n); float a = smoothstep(0.93, 0.965, dot(r, normalize(vec3(-0.55, 0.62, 0.56)))); float b = smoothstep(0.972, 0.988, dot(r, normalize(vec3(0.58, -0.56, 0.6))));
gl_FragColor = vec4(mix(c, vec3(1.0), max(a, b)), clamp(rim * 0.95 + 0.05 + a * 0.92 + b * 0.55, 0.0, 1.0));
#include <colorspace_fragment>
}`,
  });

/** A flat outline with a little thickness, like stiff paper. */
const cut = (draw: (s: Shape) => void, depth = 0.09, seg = 14) => {
  const s = new Shape();
  draw(s);
  return new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
};
const matte = (color: string) => new MeshStandardMaterial({ color, roughness: 0.94, side: DoubleSide });

function sun(scene: Scene, at: [number, number, number], power: number, size: number, color = "#fff4e2"): DirectionalLight {
  const l = new DirectionalLight(color, power);
  l.position.set(...at);
  l.castShadow = true;
  l.shadow.mapSize.set(1536, 1536);
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 60 });
  l.shadow.radius = 5;
  l.shadow.blurSamples = 12;
  l.shadow.bias = -0.0008;
  scene.add(l);
  return l;
}
/** Pops up once at the start, and ducks for a moment whenever the scene changes. */
const pop = (s: Shot, delay: number) => ease.outBack(clamp((s.t + 0.75 - delay) / 0.85)) * (1 - 0.85 * Math.sin(Math.PI * mod(s.k, 1)) ** 2);

/* -------------------------------------------------------------- bubbles */

export function bubbles({ scene, cam, colors, env, shape }: Tools): (s: Shot) => void {
  const tex = env(SOFT, ["#ffffff", colors[3] ?? "#bfeee2"]);
  const all = new Group();
  scene.add(all, new HemisphereLight("#ffffff", colors[3] ?? "#bfeee2", 1.3), new DirectionalLight("#ffffff", 1.7));
  const skin = film();
  const ball = new SphereGeometry(1, 64, 44);
  const small = new InstancedMesh(ball, skin, 30);
  small.frustumCulled = false;
  all.add(small);
  const candy = colors.slice(0, 3).map((color) => new MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, emissive: color, emissiveIntensity: 0.3, envMap: tex, envMapIntensity: 0.95 }));
  // The big ones carry something small and sweet inside.
  const big = Array.from({ length: 6 }, (_, i) => {
    const g = new Group();
    const skinned = new Mesh(ball, skin);
    skinned.renderOrder = 2;
    const inner = i % 3 === 2 ? new Mesh(new TorusGeometry(0.3, 0.15, 20, 44), candy[i % 3]) : new Mesh(shape(i % 3 ? "heart" : "star"), candy[i % 3]);
    if (i % 3 !== 2) inner.scale.setScalar(0.0088);
    g.add(inner, skinned);
    all.add(g);
    return { g, inner };
  });
  return (s) => {
    nudge(all, s);
    skin.uniforms.uT.value = s.t;
    const tall = cam.aspect < 1;
    big.forEach(({ g, inner }, i) => {
      const z = -1.5 - rnd(501, i) * 4;
      const [w, h] = reach(cam, z);
      const y = mod(rnd(502, i) * 2.7 + i * 0.45 + s.t * (0.035 + rnd(503, i) * 0.03) + s.k * 0.16, 2.7) - 1.35;
      const edge = Math.abs(y) > 0.62 ? 0.62 + rnd(504, i) * 0.3 : 0.98;
      g.position.set((i % 2 ? 1 : -1) * w * edge + Math.sin(s.t * 0.7 + i) * 0.22, y * h, z);
      g.scale.setScalar((1.05 + rnd(505, i) * 0.75) * (tall ? 0.95 : 1.25));
      inner.rotation.set(Math.sin(s.t * 0.8 + i) * 0.4, s.t * 0.9 + i, Math.sin(s.t * 0.6 + i * 2) * 0.3);
    });
    for (let i = 0; i < 30; i++) {
      const z = -8 + rnd(511, i) * 9;
      const [w, h] = reach(cam, z);
      const y = mod(rnd(512, i) * 2.4 + s.t * (0.07 + rnd(513, i) * 0.09) + s.k * 0.2, 2.4) - 1.2;
      const x = (rnd(514, i) - 0.5) * 2;
      // Only specks may pass behind the words.
      const size = Math.abs(y) < 0.5 && Math.abs(x) < 0.7 ? 0.1 : 0.12 + rnd(515, i) ** 2 * 0.5;
      M.compose(P.set(x * w + Math.sin(s.t * 1.1 + i) * 0.2, y * h, z), Q.identity(), S.setScalar(size));
      small.setMatrixAt(i, M);
    }
    small.instanceMatrix.needsUpdate = true;
  };
}

/* --------------------------------------------------------------- ribbon */

/** Long bands of satin that fold over themselves above and below the words. */
export function ribbon({ scene, cam, colors, env, shape }: Tools): (s: Shot) => void {
  const [far, satin, metal, pale] = colors;
  const tex = env([[0.4, 0.9, 30, 10, "#ffffff", 6], [-1.4, 0.2, 9, 44, "#ffffff", 3.4], [1.5, 0, 7, 44, metal, 3], [0, -0.9, 40, 8, "#ffffff", 1]], [shade(satin, 0.22), shade(far, -0.05)]);
  scene.add(new HemisphereLight("#ffffff", far, 0.8));
  const key = new DirectionalLight("#fff6e4", 2.4);
  key.position.set(-5, 9, 8);
  scene.add(key);
  const cloth = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.36, metalness: 0.18, sheen: 1, sheenColor: new Color(color).offsetHSL(0, 0, 0.28), sheenRoughness: 0.35, envMap: tex, envMapIntensity: 0.9, side: DoubleSide });
  const gilt = new MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.27, envMap: tex, envMapIntensity: 1.25, side: DoubleSide });
  const LONG = 170;
  const WIDE = 8;
  const bands = [
    { m: cloth(far), y: 0.1, amp: 0.34, wide: 3.4, z: -11, f: 1.5, turn: 0.8, q: 5.1 },
    { m: cloth(satin), y: 0.98, amp: 0.15, wide: 1.75, z: -2.6, f: 2.4, turn: 1.5, q: 0.4 },
    { m: gilt, y: 0.86, amp: 0.13, wide: 0.42, z: -1.6, f: 3.1, turn: 2.1, q: 2.2 },
    { m: cloth(satin), y: -0.94, amp: 0.13, wide: 1.95, z: -2.4, f: 2.1, turn: 1.4, q: 3.6 },
    { m: gilt, y: -0.8, amp: 0.12, wide: 0.46, z: -1.5, f: 2.8, turn: 1.9, q: 1.1 },
    { m: cloth(pale), y: -1.04, amp: 0.1, wide: 0.95, z: -1.2, f: 2.6, turn: 1.7, q: 4.4 },
  ].map((b) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array((LONG + 1) * (WIDE + 1) * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < LONG; i++)
      for (let j = 0; j < WIDE; j++) {
        const a = i * (WIDE + 1) + j;
        index.push(a, a + 1, a + WIDE + 1, a + 1, a + WIDE + 2, a + WIDE + 1);
      }
    g.setIndex(index);
    const mesh = new Mesh(g, b.m);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { ...b, g };
  });
  const petals = Array.from({ length: 16 }, (_, i) => {
    const m = new Mesh(shape("petal"), i % 3 ? gilt : cloth(pale));
    scene.add(m);
    return m;
  });
  const at = new Vector3();
  const ahead = new Vector3();
  const T = new Vector3();
  const B = new Vector3();
  const D = new Vector3();
  return (s) => {
    const tall = cam.aspect < 1;
    const sway = s.look?.x ?? 0;
    bands.forEach(({ g, y, amp, wide, z, f, turn, q }) => {
      const [w, h] = reach(cam, z);
      const spot = (u: number, to: Vector3) =>
        to.set(u * w * 1.5 + sway * 0.3, (y + amp * Math.sin(u * f + q + s.t * 0.34 + s.k * 0.7) + amp * 0.35 * Math.sin(u * f * 2.3 - s.t * 0.27 + q)) * h - (s.look?.y ?? 0) * 0.25, z + 1.1 * Math.sin(u * f * 1.3 + q * 2 - s.t * 0.22));
      const pos = g.attributes.position.array as Float32Array;
      const half = (wide / 2) * (tall ? 0.95 : 1.1);
      for (let i = 0; i <= LONG; i++) {
        const u = (i / LONG) * 2 - 1;
        spot(u, at);
        spot(u + 0.01, ahead);
        T.subVectors(ahead, at).normalize();
        B.copy(Y).addScaledVector(T, -T.y).normalize();
        D.crossVectors(T, B);
        const a = 0.35 + turn * Math.sin(u * f * 0.9 + s.t * 0.3 + q * 1.7 + s.k * 0.5);
        const c = Math.cos(a);
        const e = Math.sin(a);
        for (let j = 0; j <= WIDE; j++) {
          const v = (j / WIDE) * 2 - 1;
          // Slightly hollow across, so light runs along it.
          const dip = (v * v - 0.4) * half * 0.22;
          const o = (i * (WIDE + 1) + j) * 3;
          pos[o] = at.x + (B.x * c + D.x * e) * v * half + (D.x * c - B.x * e) * dip;
          pos[o + 1] = at.y + (B.y * c + D.y * e) * v * half + (D.y * c - B.y * e) * dip;
          pos[o + 2] = at.z + (B.z * c + D.z * e) * v * half + (D.z * c - B.z * e) * dip;
        }
      }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    });
    petals.forEach((m, i) => {
      const z = -5 + rnd(521, i) * 6;
      const [w, h] = reach(cam, z);
      const y = 1.15 - mod(rnd(522, i) * 2.3 + s.t * (0.05 + rnd(523, i) * 0.05), 2.3);
      m.position.set((i % 2 ? 1 : -1) * w * (0.66 + rnd(524, i) * 0.32) + Math.sin(s.t * 0.8 + i * 2) * 0.35, y * h, z);
      m.rotation.set(s.t * (0.5 + rnd(525, i)) + i, s.t * 0.7 + i * 2, Math.sin(s.t * 0.9 + i) * 0.9);
      m.scale.setScalar(0.0034 + rnd(526, i) * 0.0022);
    });
  };
}

/* ---------------------------------------------------------------- ocean */

export function ocean({ scene, cam, colors, env }: Tools): (s: Shot) => void {
  const [surface, middle, deep, jelly, fishColor, coral] = colors;
  const paintSky = sky(scene, [[0, surface], [0.42, middle], [1, deep]]);
  scene.fog = new Fog(middle, 13, 44);
  const tex = env([[0, 1.2, 40, 16, "#dffbff", 5], [-1.4, 0.3, 10, 30, "#9fe8ff", 2]], ["#7fd9f0", deep]);
  const top = new DirectionalLight("#dff8ff", 2.6);
  top.position.set(-3, 12, 7);
  scene.add(top, new HemisphereLight("#bff2ff", deep, 1.4));
  // Light falling in from the surface, brightest at the top.
  const ray = new PlaneGeometry(1, 1, 1, 1);
  ray.translate(0, -0.5, 0);
  ray.setAttribute("color", new BufferAttribute(Float32Array.from([1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0]), 3));
  const rays = Array.from({ length: 6 }, (_, i) => {
    const m = new Mesh(ray, new MeshBasicMaterial({ color: "#bdf6ff", vertexColors: true, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false, fog: false, side: DoubleSide }));
    m.userData.i = i;
    scene.add(m);
    return m;
  });
  /* Jellyfish: a bell that beats, with beaded arms that follow it. */
  const bell = new SphereGeometry(1, 48, 26, 0, TAU, 0, Math.PI * 0.56);
  const bead = new SphereGeometry(1, 12, 9);
  const ARMS = 7;
  const BEADS = 15;
  const jellies = [0, 1, 2].map((i) => {
    const color = i % 2 ? coral : jelly;
    const skin = new MeshPhysicalMaterial({ color, roughness: 0.18, transparent: true, opacity: 0.78, emissive: color, emissiveIntensity: 0.45, clearcoat: 1, envMap: tex, envMapIntensity: 1, side: DoubleSide });
    const g = new Group();
    const hood = new Mesh(bell, skin);
    const heart = new Mesh(bead, new MeshBasicMaterial({ color: "#fff3e2", transparent: true, opacity: 0.8 }));
    heart.scale.set(0.34, 0.26, 0.34);
    heart.position.y = 0.42;
    const arms = new InstancedMesh(bead, new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.4 }), ARMS * BEADS);
    arms.frustumCulled = false;
    g.add(heart, hood, arms);
    scene.add(g);
    return { g, hood, arms };
  });
  /* Fish with one white band. */
  const body = new SphereGeometry(1, 26, 18);
  body.scale(1, 0.58, 0.3);
  const tail = new ConeGeometry(0.5, 0.66, 20);
  tail.rotateZ(-Math.PI / 2);
  tail.scale(1, 1, 0.22);
  tail.translate(-1.14, 0, 0);
  const fin = new ConeGeometry(0.26, 0.5, 14);
  fin.scale(1, 1, 0.25);
  fin.translate(-0.1, 0.66, 0);
  const fishy = mergeGeometries([body, tail, fin].map((x) => x.toNonIndexed()))!;
  const px = fishy.attributes.position;
  const coat = new Float32Array(px.count * 3);
  const main = new Color(fishColor);
  const white = new Color("#ffffff");
  const eye = new Color("#0a1a2a");
  for (let i = 0; i < px.count; i++) {
    const [x, y, z] = [px.getX(i), px.getY(i), px.getZ(i)];
    const isEye = Math.hypot(x - 0.62, y - 0.13) < 0.1 && Math.abs(z) > 0.1;
    (isEye ? eye : Math.abs(x - 0.16) < 0.15 ? white : main).toArray(coat, i * 3);
  }
  fishy.setAttribute("color", new BufferAttribute(coat, 3));
  const FISH = 17;
  const shoal = new InstancedMesh(fishy, new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMap: tex, envMapIntensity: 0.6, emissive: fishColor, emissiveIntensity: 0.22 }), FISH);
  shoal.frustumCulled = false;
  scene.add(shoal);
  /* The bottom: sand, coral and weed that sways. */
  const floor = new Group();
  scene.add(floor);
  const sand = new MeshStandardMaterial({ color: "#f3d08c", roughness: 0.95, fog: false });
  for (const [x, y, z, r] of [[-5, -1.6, -3, 5.2], [4.5, -1.9, -2.4, 5], [0, -2.5, -0.5, 5.4], [-11, -1.5, -5, 6], [11, -1.4, -5, 6]]) {
    const dune = new Mesh(new SphereGeometry(r, 48, 24), sand);
    dune.scale.set(1.3, 0.34, 0.8);
    dune.position.set(x, y, z);
    floor.add(dune);
  }
  const tube = new CapsuleGeometry(0.17, 1, 8, 18);
  tube.translate(0, 0.5, 0);
  const reef = [coral, jelly, fishColor].map((c) => new MeshStandardMaterial({ color: c, roughness: 0.7, emissive: c, emissiveIntensity: 0.12 }));
  const plants = [-1, 1].flatMap((side) =>
    Array.from({ length: 11 }, (_, i) => {
      const m = new Mesh(tube, reef[i % 3]);
      m.userData = { side, i, high: 0.5 + rnd(531, i + (side > 0 ? 20 : 0)) * 1.15, x: rnd(532, i + side * 7) * 1.9, z: -1.4 + rnd(533, i + side * 5) * 1.8, lean: (rnd(534, i + side * 3) - 0.5) * 0.5 };
      floor.add(m);
      return m;
    }),
  );
  const BLADE = 12;
  const weeds = Array.from({ length: 12 }, (_, i) => {
    const g = new PlaneGeometry(0.3, 1, 1, BLADE);
    const m = new Mesh(g, new MeshStandardMaterial({ color: i % 2 ? "#1f9e6e" : "#53c77a", roughness: 0.7, side: DoubleSide }));
    m.frustumCulled = false;
    floor.add(m);
    return { g, m, high: 2.1 + rnd(541, i) * 2.6 };
  });
  const skin = film();
  skin.uniforms.uTint.value = 0.7;
  const air = new InstancedMesh(new SphereGeometry(1, 24, 18), skin, 34);
  air.frustumCulled = false;
  scene.add(air);
  cam.fov = 38;
  return (s) => {
    const tall = cam.aspect < 1;
    cam.position.set((s.look?.x ?? 0) * 0.9 + Math.sin(s.t * 0.2) * 0.25, -(s.look?.y ?? 0) * 0.6, 14);
    paintSky(cam);
    skin.uniforms.uT.value = s.t;
    const [w0, h0] = reach(cam, 0);
    rays.forEach((m, i) => {
      const [w, h] = reach(cam, -14);
      m.position.set((i / 5 - 0.5) * w * 1.9 + Math.sin(s.t * 0.16 + i * 1.8) * 1.6, h * 1.15, -14);
      m.scale.set(w * (0.22 + rnd(551, i) * 0.22), h * (1.5 + rnd(552, i) * 0.5), 1);
      m.rotation.z = 0.24 + Math.sin(s.t * 0.13 + i) * 0.07;
      (m.material as MeshBasicMaterial).opacity = 0.1 + 0.1 * (0.5 + 0.5 * Math.sin(s.t * 0.6 + i * 2.3));
    });
    jellies.forEach(({ g, hood, arms }, i) => {
      const beat = Math.sin(s.t * 2.1 + i * 2.2);
      const z = [-2, -3.4, -6][i];
      const [w, h] = reach(cam, z);
      const x = [0.82, -0.92, 0.2][i];
      const y = [0.82, 0.62, 1.02][i];
      g.position.set(x * w + Math.sin(s.t * 0.3 + i * 2) * 0.35, y * h + Math.sin(s.t * 0.42 + i) * 0.35 + beat * 0.07, z);
      g.rotation.z = Math.sin(s.t * 0.35 + i * 1.3) * 0.2 - x * 0.14;
      g.scale.setScalar([0.92, 0.78, 0.8][i] * (tall ? 1 : 1.2));
      hood.scale.set(1 + 0.1 * beat, 0.92 - 0.12 * beat, 1 + 0.1 * beat);
      for (let a = 0; a < ARMS; a++)
        for (let b = 0; b < BEADS; b++) {
          const ang = (a / ARMS) * TAU + 0.3;
          const d = b / BEADS;
          const r = (0.62 + 0.06 * beat) * (1 - d * 0.35);
          const wave = Math.sin(s.t * 2.1 - b * 0.42 + a) * 0.18 * d;
          M.compose(P.set(Math.cos(ang) * r + wave, -0.12 - d * 2.5 * (1 + 0.07 * beat), Math.sin(ang) * r + wave * 0.6), Q.identity(), S.setScalar(0.085 * (1 - d * 0.6)));
          arms.setMatrixAt(a * BEADS + b, M);
        }
      arms.instanceMatrix.needsUpdate = true;
    });
    for (let i = 0; i < FISH; i++) {
      const low = i % 4 ? 1 : 0;
      const dir = low ? 1 : -1;
      const z = -5 + rnd(561, i) * 4.5;
      const [w, h] = reach(cam, z);
      const run = mod(rnd(562, i) * 0.62 + s.t * 0.075 * (1 + rnd(563, i) * 0.12) + s.k * 0.1 + low * 0.5, 1.5);
      const x = dir * (run * 2 - 1.5) * w * 1.15;
      const lane = low ? -0.5 - rnd(564, i) * 0.28 : 0.8 + rnd(564, i) * 0.12;
      const y = (lane + Math.sin(s.t * 0.7 + i * 0.8) * 0.03) * h;
      // A glance to the side with every beat of the tail.
      Q.setFromAxisAngle(Y, (dir > 0 ? 0 : Math.PI) + Math.sin(s.t * 7 + i * 1.9) * 0.24);
      M.compose(P.set(x, y, z), Q, S.setScalar(0.3 + rnd(565, i) * 0.16));
      shoal.setMatrixAt(i, M);
    }
    shoal.instanceMatrix.needsUpdate = true;
    floor.position.set(0, -h0 - (tall ? 0.15 : 0.35), 0);
    plants.forEach((m) => {
      const { side, high, x, z, lean } = m.userData;
      m.position.set(side * (w0 - x * (tall ? 0.75 : 1.5)), 0, z);
      m.scale.set(1, high * (tall ? 1 : 0.85), 1);
      m.rotation.z = lean + Math.sin(s.t * 0.7 + x * 3) * 0.04;
    });
    weeds.forEach(({ g, m, high }, i) => {
      const side = i % 2 ? 1 : -1;
      m.position.set(side * (w0 * (1.02 - rnd(542, i) * (tall ? 0.34 : 0.24))), -0.2, -2.6 + rnd(543, i) * 1.6);
      const p = g.attributes.position;
      for (let r = 0; r <= BLADE; r++) {
        const u = 1 - r / BLADE;
        const bend = Math.sin(s.t * 0.9 + u * 2.6 + i) * 0.42 * u * u;
        const half = 0.17 * Math.sin(Math.PI * clamp(0.16 + u * 0.84));
        p.setXYZ(r * 2, bend - half, u * high * (tall ? 1 : 0.7), Math.sin(u * 5 + s.t + i) * 0.1);
        p.setXYZ(r * 2 + 1, bend + half, u * high * (tall ? 1 : 0.7), -Math.sin(u * 5 + s.t + i) * 0.1);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    });
    for (let i = 0; i < 34; i++) {
      const z = -4 + rnd(571, i) * 6;
      const [w, h] = reach(cam, z);
      const y = mod(rnd(572, i) * 2.3 + s.t * (0.12 + rnd(573, i) * 0.12), 2.3) - 1.15;
      const x = (i % 2 ? 1 : -1) * (0.55 + rnd(574, i) * 0.42);
      M.compose(P.set(x * w + Math.sin(s.t * 2 + i) * 0.1, y * h, z), Q.identity(), S.setScalar(0.05 + rnd(575, i) ** 2 * 0.2));
      air.setMatrixAt(i, M);
    }
    air.instanceMatrix.needsUpdate = true;
  };
}

/* -------------------------------------------------------------- village */

/** A village by the river, cut from paper and stood up in layers, like the pages of a pop-up book. */
export function village({ scene, cam, colors, shape }: Tools): (s: Shot) => void {
  const [farHill, midHill, bank, water, red, straw, wood, white] = colors;
  scene.add(new HemisphereLight("#ffffff", farHill, 1.5));
  sun(scene, [-7, 11, 13], 2.5, 15);
  const paint = { far: matte(farHill), mid: matte(midHill), bank: matte(bank), front: matte(shade(bank, -0.07)), water: matte(water), crest: matte(shade(water, 0.1)), red: matte(red), straw: matte(straw), thatch: matte(shade(straw, -0.12)), wood: matte(wood), dark: matte(shade(wood, -0.1)), white: matte(white) };
  const add = (g: BufferGeometry, m: Material, parent: Object3D, x = 0, y = 0, z = 0) => {
    const o = new Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const land = (seed: number, high: number, waves: number) =>
    cut((p) => {
      p.moveTo(-26, -9);
      for (let i = 0; i <= 90; i++) {
        const x = -26 + (i / 90) * 52;
        p.lineTo(x, high * (Math.sin(x * waves + seed) * 0.6 + Math.sin(x * waves * 2.3 + seed * 2) * 0.28));
      }
      p.lineTo(26, -9);
    }, 0.14);
  const disc = new Group();
  add(new CylinderGeometry(1.75, 1.75, 0.12, 72).rotateX(Math.PI / 2), paint.red, disc);
  for (let i = 0; i < 18; i++) {
    const r = add(cut((p) => (p.moveTo(-0.14, 2.05), p.lineTo(0.14, 2.05), p.lineTo(0.04, 2.7), p.lineTo(-0.04, 2.7)), 0.08), paint.red, disc);
    r.rotation.z = (i / 18) * TAU;
  }
  const layers = [
    { m: add(land(1, 0.95, 0.42), paint.far, scene), y: -0.36, z: -8, slide: 0.2 },
    { m: add(land(4, 0.7, 0.5), paint.mid, scene), y: -0.52, z: -5.4, slide: 0.4 },
    { m: add(land(2.2, 0.34, 0.55), paint.bank, scene), y: -0.67, z: -3, slide: 0.65 },
  ];
  const ripple = cut((p) => {
    p.moveTo(-26, -9);
    for (let i = 0; i <= 208; i++) {
      const x = -26 + i / 4;
      p.lineTo(x, 0.1 * Math.abs(Math.sin(x * 2.1)));
    }
    p.lineTo(26, -9);
  }, 0.1);
  const waves = [add(ripple, paint.water, scene), add(ripple, paint.crest, scene), add(ripple, paint.water, scene)];

  const hut = (g: Group, k: number) => {
    add(cut((p) => (p.moveTo(-0.95, 0), p.lineTo(0.95, 0), p.lineTo(0.86, 1.02), p.lineTo(-0.86, 1.02)), 0.5), k % 2 ? paint.straw : paint.wood, g, 0, 0, -0.25);
    add(cut((p) => (p.moveTo(-0.24, 0), p.lineTo(0.24, 0), p.lineTo(0.24, 0.68), p.lineTo(-0.24, 0.68)), 0.05), paint.dark, g, -0.1, 0, 0.27);
    add(cut((p) => (p.moveTo(0, 0), p.lineTo(0.3, 0), p.lineTo(0.3, 0.26), p.lineTo(0, 0.26)), 0.05), paint.dark, g, 0.38, 0.42, 0.27);
    add(cut((p) => {
      p.moveTo(-1.34, 0.86);
      p.quadraticCurveTo(-0.72, 1.5, -0.42, 1.92);
      p.quadraticCurveTo(0, 2.04, 0.42, 1.92);
      p.quadraticCurveTo(0.72, 1.5, 1.34, 0.86);
      for (let i = 0; i <= 12; i++) p.lineTo(1.34 - (i / 12) * 2.68, 0.86 - (i % 2 ? 0.08 : 0));
    }, 0.72), k % 2 ? paint.thatch : paint.straw, g, 0, 0, -0.34);
  };
  /** One long leaf that rises from the trunk and hangs down at the tip, with a cut lower edge. */
  const frond = [1, -1].map((side) =>
    cut((p) => {
      p.moveTo(0, -0.04);
      p.quadraticCurveTo(side * 0.62, 0.56, side * 1.5, -0.42);
      for (let i = 0; i <= 9; i++) {
        const u = 1 - i / 9;
        const x = side * 1.5 * u;
        const top = 2 * u * (1 - u) * 0.56 + u * u * -0.42;
        p.lineTo(x, top - 0.3 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - (i % 2 ? 0.1 : 0));
      }
    }, 0.05),
  );
  const palm = (g: Group, k: number) => {
    const high = 2.7 + rnd(601, k) * 1.1;
    const lean = (rnd(602, k) - 0.5) * 0.9;
    add(cut((p) => {
      p.moveTo(-0.13, 0);
      p.quadraticCurveTo(lean * 0.2 - 0.1, high * 0.5, lean - 0.07, high);
      p.lineTo(lean + 0.07, high);
      p.quadraticCurveTo(lean * 0.2 + 0.1, high * 0.5, 0.13, 0);
    }, 0.16), paint.dark, g);
    const crown = new Group();
    crown.position.set(lean, high, 0.06);
    crown.name = "crown";
    g.add(crown);
    [[0.95, 0.72], [0.45, 0.95], [-0.05, 1], [-0.55, 0.82]].forEach(([turn, long], i) =>
      frond.forEach((f, j) => {
        const blade = add(f, (i + j) % 2 ? paint.mid : paint.front, crown);
        blade.rotation.z = (j ? -1 : 1) * turn;
        blade.scale.setScalar(long * 0.86);
        blade.position.z = 0.05 * i + 0.02 * j;
      }),
    );
    for (const x of [-0.13, 0.13]) add(new SphereGeometry(0.12, 18, 12), paint.wood, crown, x, -0.12, 0.3);
  };
  const stack = (g: Group) => {
    for (let i = 0; i < 4; i++) add(new CylinderGeometry(0.62 - i * 0.16, 0.8 - i * 0.16, 0.46, 32), i % 2 ? paint.thatch : paint.straw, g, 0, 0.22 + i * 0.42, 0);
  };
  const things = (
    [
      ["palm", -0.86, 0], ["hut", -0.5, 1], ["palm", 0.93, 1], ["hut", 0.62, 0], ["stack", 0.16, 0], ["palm", -1.24, 1], ["palm", 1.3, 0], ["hut", -1.75, 0], ["hut", 1.8, 1], ["palm", 2.1, 1], ["palm", -2.1, 1],
    ] as [string, number, number][]
  ).map(([kind, x, row], i) => {
    const g = new Group();
    if (kind === "palm") palm(g, i);
    else if (kind === "hut") hut(g, i);
    else stack(g);
    scene.add(g);
    return { g, x, row, delay: 0.1 + i * 0.07 };
  });

  /* The boat, with its curved roof and patched sail. */
  const boat = new Group();
  scene.add(boat);
  add(cut((p) => (p.moveTo(-1.75, 0.62), p.quadraticCurveTo(-1, 0.06, 0, 0.08), p.quadraticCurveTo(1, 0.06, 1.75, 0.62), p.quadraticCurveTo(1, -0.5, 0, -0.46), p.quadraticCurveTo(-1, -0.5, -1.75, 0.62)), 0.34), paint.dark, boat);
  add(cut((p) => (p.moveTo(-0.66, 0), p.absarc(0, 0.02, 0.62, Math.PI, 0, true), p.lineTo(-0.66, 0)), 0.3), paint.straw, boat, -0.35, 0.06, 0.06);
  add(new CylinderGeometry(0.035, 0.045, 2.7, 10), paint.wood, boat, 0.5, 1.4, 0.16);
  const sail = add(cut((p) => (p.moveTo(-0.62, 0), p.quadraticCurveTo(0.1, 0.1, 0.72, 0), p.quadraticCurveTo(0.94, 0.8, 0.72, 1.62), p.quadraticCurveTo(0.1, 1.5, -0.62, 1.62), p.quadraticCurveTo(-0.42, 0.8, -0.62, 0)), 0.05), paint.white, boat, 0.42, 0.95, 0.24);
  add(cut((p) => (p.moveTo(0, 0), p.lineTo(0.44, 0.04), p.lineTo(0.4, 0.4), p.lineTo(0.02, 0.38)), 0.03), paint.red, sail, 0.16, 0.5, 0.05);

  /* What hangs in the air. */
  const thread = new CylinderGeometry(0.017, 0.017, 1, 6);
  thread.translate(0, 0.5, 0);
  const clouds = Array.from({ length: 4 }, () => {
    const g = new Group();
    const c = add(shape("cloud"), paint.white, g);
    c.scale.set(0.024, 0.021, 0.012);
    for (const x of [-0.62, 0.62]) add(thread, paint.thatch, g, x, 0.2, 0).scale.y = 12;
    scene.add(g);
    return g;
  });
  const kites = [paint.red, paint.straw].map((m, i) => {
    const g = new Group();
    add(cut((p) => (p.moveTo(0, 0.72), p.lineTo(0.52, 0.08), p.lineTo(0, -0.72), p.lineTo(-0.52, 0.08)), 0.05), m, g);
    add(cut((p) => (p.moveTo(-0.5, 0.05), p.lineTo(0.5, 0.05), p.lineTo(0.5, 0.11), p.lineTo(-0.5, 0.11)), 0.03), i ? paint.red : paint.white, g, 0, 0, 0.05);
    for (let k = 0; k < 4; k++) add(cut((p) => (p.moveTo(-0.12, 0), p.lineTo(0.12, 0.1), p.lineTo(0.12, -0.1)), 0.03, 2), i ? paint.straw : paint.white, g, 0, -0.95 - k * 0.27, 0).name = "tail";
    scene.add(g);
    return g;
  });
  cam.fov = 34;
  return (s) => {
    const tall = cam.aspect < 1;
    const drift = Math.sin(s.k * 1.25) * 0.5 + Math.sin(s.t * 0.2) * 0.12 + (s.look?.x ?? 0) * 0.9;
    cam.position.set(drift, 0.2 - (s.look?.y ?? 0) * 0.5, 17);
    const size = tall ? 0.78 : 0.76;
    const base = tall ? -0.04 : -0.17;
    const lineOf = (y: number, z: number) => reach(cam, z)[1] * (y + base);
    layers.forEach(({ m, y, z, slide }) => m.position.set(-drift * slide, lineOf(y, z), z));
    const [sw, sh] = reach(cam, -9.5);
    disc.position.set(sw * (tall ? 0.5 : 0.62), sh * (tall ? -0.2 : -0.12) - (1 - pop(s, 0)) * 3, -9.5);
    disc.rotation.z = s.t * 0.12;
    disc.scale.setScalar(tall ? 1.15 : 1.3);
    waves.forEach((m, i) => {
      m.position.set(mod(s.t * (i % 2 ? -0.32 : 0.28) + i * 0.7, 1.496) - 0.75, lineOf((tall ? -0.74 : -0.7) - i * 0.075, -1.4 + i * 0.9) + Math.sin(s.t * 1.2 + i * 1.6) * 0.045, -1.4 + i * 0.9);
    });
    things.forEach(({ g, x, row, delay }) => {
      const z = row ? -4.4 : -2.7;
      const [w] = reach(cam, z);
      const wide = tall ? w * 1.02 : 4.4;
      const px = x * wide;
      // Each stands on the hill behind it, so its foot follows that hill.
      const [seed, high, f, ly] = row ? [4, 0.7, 0.5, -0.52] : [2.2, 0.34, 0.55, -0.67];
      const hx = px + drift * (row ? 0.4 : 0.65);
      const ground = lineOf(ly, row ? -5.4 : -3) + high * (Math.sin(hx * f + seed) * 0.6 + Math.sin(hx * f * 2.3 + seed * 2) * 0.28);
      const up = pop(s, delay);
      g.position.set(px, ground - 0.12, z);
      g.scale.set(size, size * Math.max(0.02, up), size);
      g.rotation.set(-(1 - clamp(up)) * 1.3, 0, Math.sin(s.t * 0.8 + x * 5) * 0.012);
      const crown = g.getObjectByName("crown");
      if (crown) crown.rotation.z = Math.sin(s.t * 1.1 + x * 4) * 0.06;
    });
    const [bw] = reach(cam, -0.9);
    boat.position.set(mod(s.t * 0.42 + s.k * 0.9 + bw * 0.62, bw * 2 + 5) - bw - 2.5, lineOf(tall ? -0.78 : -0.73, -0.9) + 0.26 + Math.sin(s.t * 1.3) * 0.06, -0.95);
    boat.rotation.z = Math.sin(s.t * 1.1) * 0.04;
    boat.scale.setScalar(tall ? 0.66 : 0.72);
    clouds.forEach((g, i) => {
      const z = -6 + (i % 3) * 1.6;
      const [w, h] = reach(cam, z);
      const x = mod(rnd(611, i) * 0.4 + i * 0.62 + s.t * 0.012, 2.5) - 1.25;
      g.position.set(x * w, h * (0.94 - (i % 2) * 0.1) + Math.sin(s.t * 0.6 + i * 2) * 0.1, z);
      g.scale.setScalar((tall ? 0.72 : 0.95) * (0.8 + rnd(612, i) * 0.4));
      g.rotation.z = Math.sin(s.t * 0.5 + i) * 0.04;
    });
    kites.forEach((g, i) => {
      const [w, h] = reach(cam, -1.5);
      g.position.set((i ? 0.88 : -0.88) * w + Math.sin(s.t * 0.6 + i * 2) * 0.24, h * (i ? 0.7 : 0.8) + Math.cos(s.t * 0.8 + i) * 0.22, -1.5);
      g.rotation.z = (i ? 0.35 : -0.35) + Math.sin(s.t * 0.9 + i) * 0.2;
      g.scale.setScalar(tall ? 0.6 : 0.8);
      g.children.forEach((c, k) => {
        if (c.name === "tail") c.position.x = Math.sin(s.t * 3 - k * 0.8) * 0.1;
      });
    });
  };
}

/* --------------------------------------------------------------- arcade */

/** A little cube runs along blocks, jumps the gaps and picks up coins, for as long as the video lasts. */
export function arcade({ scene, cam, colors }: Tools): (s: Shot) => void {
  const [grass, soil, hero, coin, ink, cloud] = colors;
  sun(scene, [-7, 13, 12], 2.7, 14, "#ffffff");
  scene.add(new HemisphereLight("#ffffff", grass, 1.5));
  const mat = (color: string, rough = 0.78) => new MeshStandardMaterial({ color, roughness: rough });
  const block = new RoundedBoxGeometry(0.96, 0.96, 0.96, 3, 0.07);
  const COLS = 34;
  const DEEP = 3;
  const lawn = new InstancedMesh(block, mat(grass), COLS * DEEP);
  const dirt = new InstancedMesh(block, mat(soil), COLS * DEEP * 2);
  const world = new Group();
  scene.add(world);
  for (const m of [lawn, dirt]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    world.add(m);
  }
  const box = (w: number, h: number, d: number, m: Material, parent: Object3D, x = 0, y = 0, z = 0, r = 0.08) => {
    const o = new Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  /* The runner */
  const skin = mat(hero, 0.6);
  const black = mat(ink, 0.5);
  const paper = mat("#ffffff", 0.6);
  const runner = new Group();
  const body = new Group();
  runner.add(body);
  world.add(runner);
  box(1, 0.96, 0.9, skin, body, 0, 0.78, 0, 0.14);
  for (const z of [0.2, -0.2]) box(0.1, 0.3, 0.17, black, body, 0.5, 0.88, z, 0.03);
  box(0.62, 0.16, 0.96, paper, body, -0.02, 1.3, 0, 0.05);
  box(0.42, 0.3, 0.7, black, body, -0.06, 1.42, 0, 0.06);
  const face = [0.18, -0.16].map((x) => box(0.13, 0.28, 0.06, black, body, x + 0.12, 0.9, 0.45, 0.03));
  const legs = [0.24, -0.24].map((x) => box(0.26, 0.36, 0.34, black, runner, x, 0.18, 0.1, 0.06));
  /* Coins */
  const money = new MeshStandardMaterial({ color: coin, roughness: 0.32, metalness: 0.25, emissive: coin, emissiveIntensity: 0.22 });
  const disc = new CylinderGeometry(0.36, 0.36, 0.13, 36).rotateX(Math.PI / 2);
  const COINS = 15;
  const coins = Array.from({ length: COINS }, () => {
    const g = new Group();
    const c = new Mesh(disc, money);
    c.castShadow = true;
    g.add(c);
    box(0.13, 0.34, 0.19, mat(shade(coin, -0.14)), g, 0, 0, 0, 0.03);
    world.add(g);
    return g;
  });
  /* Prize blocks that hang at the top */
  const prizes = [0, 1, 2, 3].map((i) => {
    const g = new Group();
    const m = i % 2 ? money : skin;
    box(1.15, 1.15, 1.15, m, g, 0, 0, 0, 0.12);
    const q = i % 2 ? skin : paper;
    // A plus, built from two bars, on every side.
    for (let k = 0; k < 4; k++) {
      const side = new Group();
      side.rotation.y = (k * Math.PI) / 2;
      box(0.62, 0.2, 0.06, q, side, 0, 0, 0.58, 0.03);
      box(0.2, 0.62, 0.06, q, side, 0, 0, 0.58, 0.03);
      g.add(side);
    }
    scene.add(g);
    return g;
  });
  const fluff = mat(cloud, 0.95);
  const clouds = Array.from({ length: 5 }, (_, i) => {
    const g = new Group();
    for (const [x, y, w, h] of [[0, 0, 2.4, 0.62], [-0.2, 0.44, 1.4, 0.6], [0.52, 0.36, 0.7, 0.5]]) box(w, h, 0.8, fluff, g, x, y, 0, 0.1);
    g.userData.i = i;
    scene.add(g);
    return g;
  });
  cam.fov = 36;
  const EVERY = 9;
  /** True where the ground is missing. */
  const gap = (n: number) => mod(n, EVERY) === 6 || mod(n, EVERY) === 7;
  /** How high the runner is at a place along the road: it takes off before a gap and lands behind it. */
  const leap = (x: number) => {
    const p = mod(x, EVERY);
    const u = clamp((p - 4.9) / 3.6);
    return 4 * u * (1 - u) * 1.3;
  };
  return (s) => {
    const tall = cam.aspect < 1;
    const yaw = Math.sin(s.k * 1.2) * 0.16 + Math.sin(s.t * 0.24) * 0.04 + (s.look?.x ?? 0) * 0.3;
    cam.position.set(Math.sin(yaw) * 17, 2.2 - (s.look?.y ?? 0) * 1.4, Math.cos(yaw) * 17);
    cam.lookAt(0, 0, 0);
    const h = Math.tan((cam.fov * Math.PI) / 360) * 17.1;
    const w = h * cam.aspect;
    const size = tall ? 0.74 : 0.82;
    world.scale.setScalar(size);
    world.position.set(0, -h * (tall ? 0.885 : 0.83), 0.6);
    const run = s.t * 3 + s.k * 1.5;
    const x0 = -(w * (tall ? 0.42 : 0.6)) / size;
    const first = Math.floor(run - COLS / 2);
    for (let i = 0; i < COLS; i++) {
      const n = first + i;
      const x = n - run;
      const open = gap(n);
      const wave = Math.sin(n * 1.7) > 0.72 ? 0.18 : 0;
      for (let d = 0; d < DEEP; d++) {
        // The row in front lies a step lower, so the runner's feet stay in sight.
        const y = -0.5 - (d === 2 ? 0.45 : 0) + (d === 0 ? 0.35 + wave : 0);
        const k = open ? 0.0001 : 1;
        M.compose(P.set(x, y, 1 - (2 - d) * 1), Q.identity(), S.setScalar(k));
        lawn.setMatrixAt(i * DEEP + d, M);
        for (const b of [0, 1]) {
          M.compose(P.set(x, y - 1 - b, 1 - (2 - d) * 1), Q.identity(), S.setScalar(k));
          dirt.setMatrixAt((i * DEEP + d) * 2 + b, M);
        }
      }
    }
    lawn.instanceMatrix.needsUpdate = dirt.instanceMatrix.needsUpdate = true;
    const here = run + x0;
    const up = leap(here);
    const flying = up > 0.02;
    runner.position.set(x0, up, 0.1);
    body.position.y = flying ? 0 : Math.abs(Math.sin(s.t * 9)) * 0.1;
    body.rotation.z = flying ? -0.12 + 0.3 * (0.5 - clamp((mod(here, EVERY) - 4.9) / 3.6)) : Math.sin(s.t * 9) * 0.05;
    runner.rotation.y = -0.42;
    const blink = mod(s.t, 2.9) < 0.12 ? 0.12 : 1;
    face.forEach((e) => (e.scale.y = blink));
    legs.forEach((l, i) => {
      const step = Math.sin(s.t * 9 + i * Math.PI);
      l.position.set((i ? -0.24 : 0.24) + (flying ? (i ? -0.14 : 0.14) : step * 0.2), 0.18 + (flying ? 0.05 : Math.max(0, step) * 0.12), 0.1);
    });
    coins.forEach((g, i) => {
      // Three over every gap, along the jump.
      const lap = Math.floor((run - COLS / 2) / EVERY) + Math.floor(i / 3);
      const at = lap * EVERY + 5.7 + (i % 3) * 1;
      const past = here - at;
      const got = clamp(past / 0.5 + 0.4);
      const k = past > -0.2 ? 1 - got : 1;
      g.position.set(at - run, leap(at) + 0.86 + (past > -0.2 ? got * 1.3 : 0), 0.1);
      g.rotation.y = s.t * 3.2 - i * 0.5;
      g.scale.setScalar(Math.max(0.0001, k));
    });
    prizes.forEach((g, i) => {
      const side = i % 2 ? 1 : -1;
      const bump = Math.exp(-6 * mod(s.t * 0.55 + i * 0.27, 1)) * 0.5;
      g.position.set(side * w * (tall ? (i < 2 ? 0.86 : 0.36) : i < 2 ? 0.9 : 0.55), h * (i < 2 ? 0.87 : 0.97) + bump * 0.6, -1);
      g.rotation.set(0.12, Math.sin(s.t * 0.7 + i) * 0.5, 0);
      g.scale.setScalar(tall ? 0.72 : 0.86);
    });
    clouds.forEach((g, i) => {
      const x = mod(rnd(621, i) * 0.5 + i * 0.5 - s.t * (0.02 + rnd(622, i) * 0.02), 2.6) - 1.3;
      g.position.set(x * w * 1.6, h * [0.72, 1.12, 0.92, 1.02, 0.8][i], -7);
      g.scale.setScalar(tall ? 0.8 : 1.15);
    });
  };
}

/* ------------------------------------------------------------ fireworks */

export function fireworks({ scene, cam, colors }: Tools): (s: Shot) => void {
  const [top, low, ...sparks] = colors;
  const paintSky = sky(scene, [[0, top], [0.6, low], [0.79, shade(low, 0.13)], [0.8, shade(low, 0.02)], [1, shade(top, -0.02)]]);
  scene.add(new AmbientLight("#ffffff", 0.7));
  const SHOTS = 7;
  const EACH = 130;
  const N = SHOTS * EACH;
  // Each spark is dark at its tail and bright at its head.
  const streak = new CylinderGeometry(0.03, 0.006, 1, 6, 3);
  streak.setAttribute("color", fade(streak, (_x, y) => clamp(y + 0.5) ** 1.8));
  const lit = (shaded = false) => new MeshBasicMaterial({ color: "#ffffff", vertexColors: shaded, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
  const sparksUp = new InstancedMesh(streak, lit(true), N);
  // The same sparks again, faint and upside down on the water.
  const below = new InstancedMesh(streak, lit(true), N);
  const soft = new RingGeometry(0, 1, 40, 12);
  soft.setAttribute("color", fade(soft, (x, y) => Math.max(0, 1 - Math.hypot(x, y)) ** 2.4));
  const glow = new InstancedMesh(soft, lit(true), SHOTS);
  for (const m of [sparksUp, below, glow]) {
    m.frustumCulled = false;
    m.setColorAt(0, new Color());
    scene.add(m);
  }
  /* A town on the far bank, with some of its lights on. */
  const HOUSES = 40;
  const homes = new InstancedMesh(new BoxGeometry(1, 1, 0.4), new MeshBasicMaterial({ color: shade(top, 0.015), toneMapped: false }), HOUSES);
  homes.frustumCulled = false;
  const LAMPS = 190;
  const lamps = new InstancedMesh(new PlaneGeometry(0.085, 0.12), new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), LAMPS);
  lamps.frustumCulled = false;
  scene.add(homes, lamps);
  const stars = new InstancedMesh(new CircleGeometry(1, 8), lit(), 90);
  stars.frustumCulled = false;
  scene.add(stars);
  const tone = new Color();
  const second = new Color();
  const lamp = new Color();
  const tints = sparks.map((c) => new Color(c));
  const dir = new Vector3();
  const from = new Vector3();
  const flat = Array.from({ length: EACH }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / EACH;
    const r = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(i * 2.399963) * r, y, Math.sin(i * 2.399963) * r);
  });
  const LIFE = 2.5;
  const RISE = 0.62;
  return (s) => {
    const tall = cam.aspect < 1;
    cam.position.set((s.look?.x ?? 0) * 1.2 + Math.sin(s.k * 1.3) * 0.5, -(s.look?.y ?? 0) * 0.5, 13);
    paintSky(cam);
    const Zs = -7;
    const [w, h] = reach(cam, Zs);
    const shore = -h * 0.6;
    for (let b = 0; b < SHOTS; b++) {
      const clock = s.t + 1.5 + b * (LIFE / SHOTS) * 1.31;
      const n = Math.floor(clock / LIFE);
      const age = clock - n * LIFE;
      const id = n * 13 + b * 101;
      const near = b % 3 === 2;
      // High above the words, or low beside them.
      from.set((rnd(701, id) * 2 - 1) * w * 0.86, h * (near ? 0.12 + rnd(702, id) * 0.22 : 0.52 + rnd(702, id) * 0.4), Zs - rnd(703, id) * 3);
      if (near) from.x = Math.sign(from.x || 1) * w * (0.82 + rnd(701, id) * 0.14);
      const size = (tall ? 0.95 : 1.15) * (0.75 + rnd(704, id) * 0.6);
      const kind = Math.floor(rnd(705, id) * 4);
      tone.copy(tints[Math.floor(rnd(706, id) * tints.length)]);
      second.copy(tints[Math.floor(rnd(707, id) * tints.length)]);
      const since = age - RISE;
      M.compose(from, Q.identity(), S.setScalar(size * 5.4 * (0.6 + 0.4 * clamp(since * 6))));
      glow.setMatrixAt(b, M);
      glow.setColorAt(b, lamp.copy(tone).multiplyScalar(since > 0 ? 0.34 * Math.exp(-since * 2.4) : 0));
      for (let i = 0; i < EACH; i++) {
        const at = b * EACH + i;
        let bright = 0;
        let long = 0.05;
        if (since <= 0) {
          // On its way up: a short tail made of a few sparks.
          const q = ease.outCubic(clamp(age / RISE));
          if (i < 9) {
            P.set(from.x + Math.sin(age * 30 + i) * 0.02, lerp(shore, from.y, clamp(q - i * 0.018)), from.z);
            Q.identity();
            bright = 0.75 * (1 - i / 9) * (1 - q * 0.55);
            long = 0.34;
          }
        } else {
          dir.copy(flat[i]);
          if (kind === 1) {
            // A flat ring, tilted.
            const a = (i / EACH) * TAU;
            dir.set(Math.cos(a), Math.sin(a) * 0.36, Math.sin(a) * 0.9).applyAxisAngle(Z, rnd(708, id) - 0.5);
            if (i % 3 === 0) dir.copy(flat[i]).multiplyScalar(0.42);
          }
          const slow = kind === 2 ? 1.5 : 2.3;
          const v = 4.5 * size * (0.86 + 0.14 * rnd(709, i));
          const fall = kind === 2 ? 0.95 : 0.6;
          const d = (v * (1 - Math.exp(-slow * since))) / slow;
          P.set(from.x + dir.x * d, from.y + dir.y * d - fall * since * since, from.z + dir.z * d);
          const speed = v * Math.exp(-slow * since);
          dir.multiplyScalar(speed).y -= 2 * fall * since;
          long = 0.1 + dir.length() * (kind === 2 ? 0.34 : 0.2);
          Q.setFromUnitVectors(Y, dir.normalize());
          const left = clamp(1 - since / (LIFE - RISE));
          const blinks = since > 0.9 ? 0.45 + 0.55 * rnd(711 + i, Math.floor(s.t * 14)) : 1;
          bright = 1.3 * left ** 1.3 * blinks;
        }
        // The middle of the frame belongs to the words, so sparks that cross it are only a glimmer.
        const across = clamp((Math.abs(P.x) / w - 0.86) * 6);
        const above = clamp((P.y / h - 0.42) * 4.5);
        if (P.y > -0.4 * h) bright *= 0.26 + 0.74 * Math.max(across, above);
        const c = kind === 3 && i % 2 ? second : tone;
        M.compose(P, Q, S.set(1, long, 1));
        if (bright <= 0.004) M.makeScale(0, 0, 0);
        sparksUp.setMatrixAt(at, M);
        sparksUp.setColorAt(at, lamp.copy(c).multiplyScalar(bright));
        // Mirrored at the shore and pressed flat, with a little shiver.
        P.y = shore - (P.y - shore) * 0.3 + Math.sin(s.t * 5 + P.x * 6) * 0.03;
        P.x += Math.sin(P.y * 16 + s.t * 4) * 0.06;
        M.compose(P, Q, S.set(1.4, long * 0.5, 1));
        if (bright <= 0.004) M.makeScale(0, 0, 0);
        below.setMatrixAt(at, M);
        below.setColorAt(at, lamp.copy(c).multiplyScalar(bright * 0.2));
      }
    }
    for (const m of [sparksUp, below, glow]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
    for (let i = 0; i < HOUSES; i++) {
      const x = ((i + 0.5) / HOUSES - 0.5) * 2 * Math.max(w, 7) * 1.15;
      const wide = (Math.max(w, 7) / HOUSES) * 2.3 * (0.75 + rnd(721, i) * 0.6);
      const high = 0.35 + rnd(722, i) ** 2 * 1.7;
      homes.setMatrixAt(i, M.compose(P.set(x, shore + high / 2, Zs - 1), Q.identity(), S.set(wide, high, 1)));
      for (let k = 0; k < 4; k++) {
        const at = i * 4 + k;
        const on = rnd(723, at) > 0.36 && rnd(724, at) * high > 0.12;
        P.set(x + (rnd(725, at) - 0.5) * wide * 0.66, shore + 0.12 + rnd(724, at) * (high - 0.2), Zs - 0.7);
        lamps.setMatrixAt(at, M.compose(P, Q.identity(), S.setScalar(on ? 1 : 0)));
        lamps.setColorAt(at, tone.set(k % 3 ? "#ffd27a" : "#fff0c9").multiplyScalar(0.55 + 0.35 * Math.sin(s.t * 0.9 + at * 2.1) ** 2));
      }
    }
    for (let i = HOUSES * 4; i < LAMPS; i++) lamps.setMatrixAt(i, M.makeScale(0, 0, 0));
    homes.instanceMatrix.needsUpdate = lamps.instanceMatrix.needsUpdate = true;
    if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
    for (let i = 0; i < 90; i++) {
      const [fw, fh] = reach(cam, -30);
      M.compose(P.set((rnd(731, i) * 2 - 1) * fw, (rnd(732, i) * 1.5 - 0.5) * fh, -30), Q.identity(), S.setScalar(0.03 + rnd(733, i) * 0.05));
      stars.setMatrixAt(i, M);
      stars.setColorAt(i, tone.set("#dfe8ff").multiplyScalar(0.25 + 0.6 * Math.sin(s.t * (0.8 + rnd(734, i)) + i) ** 2));
    }
    stars.instanceMatrix.needsUpdate = true;
    stars.instanceColor!.needsUpdate = true;
  };
}
