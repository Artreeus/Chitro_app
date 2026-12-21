import {
  AdditiveBlending, AmbientLight, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SphereGeometry, SpotLight, TorusGeometry, TubeGeometry, Vector3,
  type Camera, type Material, type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, ease, mod, rnd } from "../math";
import type { WorldKind } from "./kinds";
import { M, P, Q, S, SOFT, X, Y, Z, nudge, reach, shade, type EnvMaker, type ShapeMaker, type Shot, type Tools, type World } from "./tools";
import { arcade, bubbles, fireworks, ocean, ribbon, village } from "./worldsMore";

/* ------------------------------------------------------------- balloons */

function balloons({ scene, cam, colors, env, shape }: Tools): (s: Shot) => void {
  const tex = env(SOFT, [colors[4] ?? "#ffffff", "#b9b2d8"]);
  const paint = colors.slice(0, 4).map((color) => new MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMap: tex, envMapIntensity: 0.95 }));
  const round = new SphereGeometry(1, 48, 32);
  round.scale(1, 1.14, 1);
  const knot = new ConeGeometry(0.13, 0.2, 20);
  const all = new Group();
  scene.add(all, new HemisphereLight("#ffffff", colors[1], 1), new DirectionalLight("#ffffff", 1.6));
  const items = Array.from({ length: 15 }, (_, i) => {
    const g = new Group();
    const kind = i % 5;
    const mat = paint[i % 4];
    if (kind === 1 || kind === 3) {
      const m = new Mesh(shape(kind === 1 ? "star" : "heart"), mat);
      m.scale.setScalar(0.021);
      g.add(m);
    } else if (kind === 4) g.add(new Mesh(new TorusGeometry(0.72, 0.34, 28, 56), mat));
    else {
      const n = new Mesh(knot, mat);
      n.position.y = -1.2;
      g.add(new Mesh(round, mat), n);
    }
    all.add(g);
    return g;
  });
  return (s) => {
    nudge(all, s);
    items.forEach((g, i) => {
      const z = -2 - rnd(301, i) * 11;
      const [w, h] = reach(cam, z);
      const left = i % 2 ? 1 : -1;
      const size = 0.75 + rnd(302, i) * 0.85;
      const y = mod(rnd(303, i) * 2.6 + s.t * (0.045 + rnd(304, i) * 0.04) + s.k * 0.12, 2.6) - 1.3;
      // Balloons keep to the sides at eye level, and may only drift inwards above and below the words.
      const inward = Math.abs(y) > 0.66 ? rnd(305, i) * 0.6 : 0.02;
      g.position.set(left * w * (1.06 - inward) + Math.sin(s.t * 0.6 + i) * 0.16, y * h, z);
      g.scale.setScalar(size * (cam.aspect < 1 ? 1 : 1.15));
      g.rotation.set(Math.sin(s.t * 0.5 + i * 2) * 0.24, Math.sin(s.t * 0.42 + i) * 0.7, Math.sin(s.t * 0.7 + i * 1.3) * 0.18);
    });
  };
}

/* --------------------------------------------------------------- liquid */

function liquid({ scene, cam, colors, env }: Tools): (s: Shot) => void {
  const tex = env([[0.2, 1, 40, 8, "#ffffff", 8], [-1.4, 0.1, 7, 50, "#ffffff", 6], [1.5, 0, 9, 50, colors[1], 5], [0, -0.8, 50, 8, colors[2], 3], [3, 0.4, 30, 20, "#ffffff", 2]], [colors[0], "#120a0a"]);
  const mat = new MeshPhysicalMaterial({ color: "#ffffff", metalness: 1, roughness: 0.035, envMap: tex, envMapIntensity: 1.2 });
  const ball = new IcosahedronGeometry(1, 26);
  ball.deleteAttribute("normal");
  ball.deleteAttribute("uv");
  const base = mergeVertices(ball);
  const rest = Float32Array.from(base.attributes.position.array);
  const blobs = [0, 1].map(() => {
    const m = new Mesh(base.clone(), mat);
    scene.add(m);
    return m;
  });
  const drops = Array.from({ length: 9 }, () => {
    const m = new Mesh(new SphereGeometry(1, 32, 24), mat);
    scene.add(m);
    return m;
  });
  const wave = (m: Mesh, t: number, amp: number) => {
    const pos = m.geometry.attributes.position;
    const a = pos.array as Float32Array;
    for (let i = 0; i < a.length; i += 3) {
      const x = rest[i], y = rest[i + 1], z = rest[i + 2];
      const d = 1 + amp * (Math.sin(x * 2.3 + t) * 0.5 + Math.sin(y * 2.9 - t * 0.8 + 2) * 0.36 + Math.sin(z * 3.4 + t * 1.15 + x * 1.7) * 0.28);
      a[i] = x * d;
      a[i + 1] = y * d;
      a[i + 2] = z * d;
    }
    pos.needsUpdate = true;
    m.geometry.computeVertexNormals();
  };
  return (s) => {
    const spots = [[0.98, 0.9, 2.5], [-0.94, -0.8, 2.9]];
    blobs.forEach((m, i) => {
      const [w, h] = reach(cam, -3);
      const swap = Math.cos(s.k * Math.PI * 0.5);
      const [nx, ny, r] = spots[i];
      wave(m, s.t * 0.75 + i * 3, 0.3);
      m.position.set(nx * w * (0.92 + 0.08 * swap) + (s.look?.x ?? 0) * 0.5, ny * h + Math.sin(s.t * 0.5 + i) * 0.25 - (s.look?.y ?? 0) * 0.4, -3);
      m.scale.setScalar(r * (cam.aspect < 1 ? 0.82 : 1));
      m.rotation.set(s.t * 0.14 + i, s.t * 0.19 + s.k * 0.8, 0);
    });
    drops.forEach((m, i) => {
      const z = -1 - rnd(311, i) * 5;
      const [w, h] = reach(cam, z);
      const a = rnd(312, i) * 6.3 + s.t * 0.11 + s.k * 0.35;
      m.position.set(Math.cos(a) * w * (0.86 + rnd(313, i) * 0.2), Math.sin(a) * h * (0.82 + rnd(314, i) * 0.2), z);
      m.scale.setScalar(0.09 + rnd(315, i) ** 2 * 0.4);
    });
  };
}

/* ----------------------------------------------------------------- toys */

function toys({ scene, cam, colors }: Tools): (s: Shot) => void {
  const [wall, a, b, c, d] = colors;
  const mat = (color: string) => new MeshStandardMaterial({ color, roughness: 0.93 });
  const [ma, mb, mc, md] = [a, b, c, d].map(mat);
  const set = new Group();
  scene.add(set);
  const floor = new Mesh(new PlaneGeometry(80, 80), mat(wall));
  floor.rotation.x = -Math.PI / 2;
  const back = new Mesh(new PlaneGeometry(90, 60), mat(wall));
  back.position.set(0, 20, -9);
  floor.receiveShadow = back.receiveShadow = true;
  scene.add(floor, back);
  const sun = new DirectionalLight("#fff4e4", 3);
  sun.position.set(-7, 13, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 14, bottom: -9, near: 1, far: 40 });
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 14;
  sun.shadow.bias = -0.0008;
  scene.add(sun, new HemisphereLight("#ffffff", wall, 1.15));
  const add = (g: BufferGeometry, m: Material, x: number, y: number, z: number, parent: Object3D = set) => {
    const o = new Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const left = new Group();
  const right = new Group();
  set.add(left, right);
  add(new CylinderGeometry(0.9, 0.9, 2.6, 48), ma, -0.3, 1.3, -1.6, left);
  add(new ConeGeometry(0.95, 1.9, 48), mb, 1.35, 0.95, 0.5, left);
  const ringOnTop = add(new TorusGeometry(0.62, 0.27, 28, 64), md, -0.3, 3.45, -1.6, left);
  for (let i = 0; i < 4; i++) add(new RoundedBoxGeometry(0.62, 0.45 * (i + 1), 1.5, 4, 0.09), i % 2 ? mc : mb, -1.05 + i * 0.63, 0.225 * (i + 1), -1.2, right);
  const arch = add(new TorusGeometry(1.05, 0.33, 28, 60, Math.PI), ma, 0.2, 0, 0.9, right);
  arch.rotation.y = -0.3;
  const top = add(new SphereGeometry(0.5, 40, 28), md, 0.85, 2.3, -1.2, right);
  const ball = add(new SphereGeometry(0.58, 48, 32), mc, 0, 0.58, 2);
  const stripe = add(new TorusGeometry(0.56, 0.06, 16, 60), mb, 0, 0, 0, ball);
  stripe.rotation.y = 0.4;
  const hang = Array.from({ length: 5 }, (_, i) => add(i % 2 ? new CapsuleGeometry(0.34, 0.7, 10, 28) : new IcosahedronGeometry(0.55, 0), [ma, mb, mc, md][i % 4], 0, 0, 0));
  cam.fov = 34;
  return (s) => {
    const tall = cam.aspect < 1;
    const dist = tall ? 17.5 : 14.5;
    const yaw = Math.sin(s.k * 1.2) * 0.2 + Math.sin(s.t * 0.21) * 0.05 * s.power + (s.look?.x ?? 0) * 0.35;
    const level = tall ? 4.75 : 3.7;
    cam.position.set(Math.sin(yaw) * dist, level + 0.9 - (s.look?.y ?? 0) * 1.4, Math.cos(yaw) * dist);
    cam.lookAt(0, level, 0);
    const hw = Math.tan((cam.fov * Math.PI) / 360) * dist * cam.aspect;
    left.position.set(-hw + (tall ? 0.95 : 1.3), 0, 0.2);
    right.position.set(hw - (tall ? 1 : 1.4), 0, 0);
    left.scale.setScalar(0.74);
    right.scale.setScalar(0.78);
    ringOnTop.rotation.y = s.t * 0.9;
    top.position.y = 2.3 + Math.abs(Math.sin(s.t * 1.9)) * 0.75;
    // The ball rolls without slipping: distance divided by radius is the angle it has turned.
    const roll = Math.sin(s.t * 0.55) * hw * 0.62;
    ball.position.set(roll, 0.58, 2.1);
    ball.rotation.set(0, 0, -roll / 0.58);
    const topY = level + Math.tan((cam.fov * Math.PI) / 360) * dist;
    hang.forEach((o, i) => {
      o.position.set((((i + 0.5) / 5) * 2 - 1) * hw * 0.94, topY - 0.35 - rnd(321, i) * 0.5 - Math.abs(i - 2) * 0.32 + Math.sin(s.t * 0.9 + i * 1.7) * 0.16, -1.5 + rnd(322, i) * 2);
      o.rotation.set(s.t * 0.3 + i, s.t * 0.42 + i * 2, Math.sin(s.t * 0.5 + i) * 0.4);
    });
  };
}

/* ----------------------------------------------------------------- city */

function city({ scene, colors }: Tools): { camera: Camera; update: (s: Shot) => void } {
  const [ground, a, b, c] = colors;
  const cam = new OrthographicCamera(-1, 1, 1, -1, -60, 120);
  const N = 25;
  const count = N * N;
  const box = new RoundedBoxGeometry(0.88, 1, 0.88, 3, 0.07);
  box.translate(0, 0.5, 0);
  const mesh = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.8 }), count);
  mesh.castShadow = mesh.receiveShadow = true;
  const tone = new Color();
  const calm = new Color(ground);
  const paints = [a, b, c].map((x) => new Color(x));
  for (let i = 0; i < count; i++) mesh.setColorAt(i, calm);
  const sun = new DirectionalLight("#ffffff", 2.7);
  sun.position.set(-9, 20, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0009;
  scene.add(mesh, sun, new HemisphereLight("#ffffff", ground, 1.5));
  const right = new Vector3();
  const up = new Vector3();
  const put = mesh.instanceMatrix.array as Float32Array;
  return {
    camera: cam,
    update(s) {
      const aspect = s.W / s.H;
      const half = aspect < 1 ? 8.6 : 6.6;
      cam.left = -half * aspect;
      cam.right = half * aspect;
      cam.top = half;
      cam.bottom = -half;
      const yaw = Math.PI / 4 + Math.sin(s.k * 1.1) * 0.16 + (s.look?.x ?? 0) * 0.35;
      cam.position.set(Math.sin(yaw) * 20, 17 - (s.look?.y ?? 0) * 5, Math.cos(yaw) * 20);
      cam.lookAt(0, 0, 0);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      right.setFromMatrixColumn(cam.matrixWorld, 0);
      up.setFromMatrixColumn(cam.matrixWorld, 1);
      for (let i = 0; i < count; i++) {
        const x = (i % N) - (N - 1) / 2;
        const z = Math.floor(i / N) - (N - 1) / 2;
        P.set(x, 0, z);
        // Where this block stands on the screen decides how tall it may grow: low under the words.
        const sx = P.dot(right) / (half * aspect);
        const sy = P.dot(up) / half;
        const edge = clamp((Math.max(Math.abs(sx) * 0.62, Math.abs(sy + 0.06)) - 0.64) / 0.34);
        const wave = 0.5 + 0.5 * Math.sin(s.t * 1.25 * (0.6 + 0.4 * s.power) + x * 0.55 + Math.cos(z * 0.5) * 2 + s.k * 2);
        const tall = 0.35 + 0.1 * wave + edge * (0.5 + rnd(331, i) * 2.6) * (0.35 + 0.65 * wave);
        // Blocks only move and stretch, so the matrix is written directly.
        put.set([1, 0, 0, 0, 0, tall, 0, 0, 0, 0, 1, 0, x, 0, z, 1], i * 16);
        const lit = edge > 0.02 && rnd(332, i) > 0.42 ? clamp(edge * 3) : 0;
        mesh.setColorAt(i, tone.copy(calm).lerp(paints[Math.floor(rnd(333, i) * 3)], lit));
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    },
  };
}

/* --------------------------------------------------------------- tunnel */

function tunnel({ scene, cam, colors }: Tools): (s: Shot) => void {
  const [dark, a, b, c] = colors;
  scene.fog = new Fog(dark, 14, 62);
  cam.fov = 62;
  const GAP = 3.4;
  const COUNT = 20;
  const bar = new RoundedBoxGeometry(1, 0.34, 0.6, 3, 0.1);
  const tones = [a, b, c].map((x) => new MeshBasicMaterial({ color: x }));
  const dull = new MeshStandardMaterial({ color: shade(dark, 0.09), roughness: 0.45, metalness: 0.3 });
  const rings = Array.from({ length: COUNT }, (_, i) => {
    const g = new Group();
    for (let k = 0; k < 4; k++) {
      const beam = new Mesh(bar, dull);
      const lamp = new Mesh(new RoundedBoxGeometry(1, 0.07, 0.12, 2, 0.03), tones[i % 3]);
      beam.userData.k = lamp.userData.k = k;
      g.add(beam, lamp);
    }
    scene.add(g);
    return g;
  });
  const dash = new InstancedMesh(new CapsuleGeometry(0.035, 1.9, 4, 10), new MeshBasicMaterial({ color: "#ffffff" }), 60);
  scene.add(dash, new AmbientLight("#ffffff", 1.1));
  const lamp = new DirectionalLight(a, 2);
  lamp.position.set(0, 4, 6);
  scene.add(lamp);
  const lie = new Quaternion().setFromAxisAngle(X, Math.PI / 2);
  return (s) => {
    const tall = cam.aspect < 1;
    const w = tall ? 4.6 : 9.2;
    const h = tall ? 7.9 : 5.3;
    const run = s.t * 5.2 * (0.55 + 0.45 * s.power) + s.k * 7;
    cam.position.set(Math.sin(s.t * 0.5) * 0.35 + (s.look?.x ?? 0) * 1.3, Math.cos(s.t * 0.41) * 0.3 - (s.look?.y ?? 0) * 1.1, 6);
    cam.lookAt(0, 0, -26);
    cam.rotation.z += Math.sin(s.k * 1.6) * 0.1 + Math.sin(s.t * 0.3) * 0.03;
    rings.forEach((g, i) => {
      const z = mod(i * GAP + run, COUNT * GAP) - COUNT * GAP + 8;
      const lap = Math.floor((i * GAP + run) / (COUNT * GAP));
      g.position.z = z;
      g.rotation.z = Math.sin(z * 0.045 + s.t * 0.3) * 0.32;
      for (const m of g.children as Mesh[]) {
        const k = m.userData.k as number;
        const flat = k % 2 === 0;
        const inner = (m.material as Material) !== dull ? 0.2 : 0;
        const at = (k < 2 ? 1 : -1) * ((flat ? h : w) / 2 - inner);
        m.position.set(flat ? 0 : at, flat ? at : 0, inner ? 0.3 : 0);
        m.rotation.z = flat ? 0 : Math.PI / 2;
        m.scale.x = (flat ? w : h) - (inner ? 0.9 : -0.3);
        if (inner) m.material = tones[mod(i + lap, 3)];
      }
    });
    for (let i = 0; i < 60; i++) {
      const z = mod(rnd(341, i) * 70 + run * (1.5 + rnd(342, i)), 70) - 62;
      const ang = rnd(343, i) * Math.PI * 2;
      const r = 0.72 + rnd(344, i) * 0.24;
      P.set((Math.cos(ang) * w * r) / 2, (Math.sin(ang) * h * r) / 2, z);
      M.compose(P, lie, S.set(1, 1, 1));
      dash.setMatrixAt(i, M);
    }
    dash.instanceMatrix.needsUpdate = true;
  };
}

/* ---------------------------------------------------------------- stage */

function stage({ scene, cam, colors, env }: Tools): (s: Shot) => void {
  const [cloth, metal, lightColor] = colors;
  const tex = env([[0, 1, 30, 10, "#fff2d4", 8], [-1.5, 0.2, 8, 40, "#ffe6b0", 5], [1.5, 0.2, 8, 40, "#ffd08a", 4]], ["#3a2412", "#0a0504"]);
  const gold = new MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.24, envMap: tex, envMapIntensity: 1.2 });
  const velvet = new MeshStandardMaterial({ color: cloth, roughness: 0.95, side: DoubleSide });
  // A curtain is a sheet whose depth follows a wave.
  const sheet = new PlaneGeometry(40, 26, 260, 1);
  const pos = sheet.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(x * 2.9) * 0.42 + Math.sin(x * 6.1 + 1) * 0.12);
  }
  sheet.computeVertexNormals();
  const curtain = new Mesh(sheet, velvet);
  curtain.position.set(0, 9, -7);
  curtain.receiveShadow = true;
  const floor = new Mesh(new PlaneGeometry(70, 50), new MeshStandardMaterial({ color: shade(cloth, -0.06), roughness: 0.38, metalness: 0.2, envMap: tex, envMapIntensity: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const podium = new Group();
  const tier = (r: number, y: number, h: number) => {
    const body = new Mesh(new CylinderGeometry(r, r, h, 96), new MeshStandardMaterial({ color: shade(cloth, 0.03), roughness: 0.5 }));
    body.position.y = y + h / 2;
    const rim = new Mesh(new TorusGeometry(r, 0.055, 16, 140), gold);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = y + h;
    body.castShadow = body.receiveShadow = true;
    podium.add(body, rim);
  };
  tier(3.3, 0, 0.5);
  tier(2.45, 0.5, 0.5);
  tier(1.65, 1, 0.55);
  scene.add(curtain, floor, podium, new AmbientLight("#ffdfb0", 0.55));
  const beam = new ConeGeometry(2.3, 17, 48, 1, true);
  beam.translate(0, -8.5, 0);
  const haze = [0, 1, 2].map(() => {
    const m = new Mesh(beam, new MeshBasicMaterial({ color: lightColor, transparent: true, opacity: 0.075, blending: AdditiveBlending, side: DoubleSide, depthWrite: false }));
    const l = new SpotLight(lightColor, 900, 60, 0.32, 0.75, 1.7);
    l.castShadow = false;
    scene.add(m, l, l.target);
    return { m, l };
  });
  const flakes = new InstancedMesh(new PlaneGeometry(0.17, 0.28), new MeshStandardMaterial({ color: metal, metalness: 0.9, roughness: 0.3, envMap: tex, envMapIntensity: 1.5, side: DoubleSide }), 90);
  scene.add(flakes);
  cam.fov = 38;
  return (s) => {
    const tall = cam.aspect < 1;
    const dist = tall ? 19 : 14;
    const yaw = Math.sin(s.k * 1.2) * 0.18 + Math.sin(s.t * 0.2) * 0.05 + (s.look?.x ?? 0) * 0.3;
    const level = tall ? 5.2 : 4.5;
    cam.position.set(Math.sin(yaw) * dist, level + 0.6 - (s.look?.y ?? 0) * 1.5, Math.cos(yaw) * dist);
    cam.lookAt(0, level, 0);
    podium.rotation.y = s.t * 0.3;
    podium.scale.setScalar(tall ? 1 : 0.9);
    haze.forEach(({ m, l }, i) => {
      const a = Math.sin(s.t * 0.7 + i * 2.1 + s.k) * 0.34 + (i - 1) * 0.12;
      const x = (i - 1) * (tall ? 3.4 : 6.5);
      m.position.set(x, 15.5, -1.5);
      m.rotation.set(0, 0, a - (i - 1) * 0.24);
      l.position.copy(m.position);
      l.target.position.set(x + Math.sin(a - (i - 1) * 0.24) * 15, 0, -1);
    });
    for (let i = 0; i < 90; i++) {
      const y = mod(rnd(351, i) * 17 - s.t * (1 + rnd(352, i) * 1.1), 17) - 0.5;
      const side = (rnd(353, i) - 0.5) * 2;
      P.set(side * (tall ? 5.2 : 11) + Math.sin(s.t * 1.3 + i) * 0.4, y, -4 + rnd(354, i) * 8);
      Q.setFromAxisAngle(S.set(rnd(355, i) - 0.5, 1, rnd(356, i) - 0.5).normalize(), s.t * (2 + rnd(357, i) * 3) + i);
      M.compose(P, Q, S.set(1, 1, 1));
      flakes.setMatrixAt(i, M);
    }
    flakes.instanceMatrix.needsUpdate = true;
  };
}

/* --------------------------------------------------------------- planet */

function planet({ scene, cam, colors }: Tools): (s: Shot) => void {
  const [sea, land, arc, spark] = colors;
  const R = 6;
  const globe = new Group();
  scene.add(globe, new AmbientLight("#ffffff", 0.7));
  const sun = new DirectionalLight("#ffffff", 2.6);
  sun.position.set(-8, 9, 8);
  scene.add(sun);
  globe.add(new Mesh(new SphereGeometry(R, 96, 64), new MeshStandardMaterial({ color: sea, roughness: 0.75 })));
  // Dots sit on an even spiral. Slow waves over the sphere group them into land.
  const N = 5200;
  const spots: Vector3[] = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const v = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const n = Math.sin(v.x * 2.7 + 1.2) + Math.sin(v.y * 3.3 + v.z * 2.1) + Math.sin(v.z * 3.9 - v.x * 1.8 + 2) + 0.6 * Math.sin(v.y * 7.1 + v.x * 6.3);
    if (n > 0.32) spots.push(v);
  }
  const dots = new InstancedMesh(new CylinderGeometry(0.066, 0.066, 0.05, 10), new MeshStandardMaterial({ color: land, roughness: 0.55 }), spots.length);
  spots.forEach((v, i) => dots.setMatrixAt(i, M.compose(P.copy(v).multiplyScalar(R + 0.01), Q.setFromUnitVectors(Y, v), S.set(1, 1, 1))));
  globe.add(dots);
  const paths = Array.from({ length: 16 }, (_, i) => {
    const a = spots[Math.floor(rnd(361, i) * spots.length)];
    let b = spots[Math.floor(rnd(362, i) * spots.length)];
    for (let k = 1; a.dot(b) < 0.1 || a.dot(b) > 0.85; k++) b = spots[Math.floor(rnd(362 + k, i) * spots.length)];
    const lift = 1 + (1 - a.dot(b)) * 0.42;
    const curve = new CatmullRomCurve3([0, 0.2, 0.5, 0.8, 1].map((q) => new Vector3().lerpVectors(a, b, q).normalize().multiplyScalar(R * (1 + (lift - 1) * Math.sin(q * Math.PI)))));
    const tube = new Mesh(new TubeGeometry(curve, 72, 0.05, 8), new MeshBasicMaterial({ color: arc }));
    const dot = new Mesh(new SphereGeometry(0.14, 20, 14), new MeshBasicMaterial({ color: spark }));
    globe.add(tube, dot);
    return { curve, tube, dot, full: tube.geometry.index!.count };
  });
  const moons = [0, 1].map((i) => {
    const m = new Mesh(new SphereGeometry(i ? 0.34 : 0.55, 40, 28), new MeshStandardMaterial({ color: i ? spark : arc, roughness: 0.6 }));
    scene.add(m);
    return m;
  });
  const halo = new Mesh(new SphereGeometry(R * 1.035, 96, 64), new MeshBasicMaterial({ color: land, transparent: true, opacity: 0.09 }));
  scene.add(halo);
  cam.fov = 36;
  return (s) => {
    const tall = cam.aspect < 1;
    cam.position.set(0, 0, 24);
    const [w, h] = reach(cam, 0);
    const size = tall ? (w / R) * 1.42 : (w / R) * 0.78;
    globe.position.set((s.look?.x ?? 0) * 0.4, -h - R * size * (tall ? 0.34 : 0.62), 0);
    globe.scale.setScalar(size);
    halo.position.copy(globe.position);
    halo.scale.setScalar(size);
    globe.rotation.set(0.5 + (s.look?.y ?? 0) * 0.3, s.t * 0.13 + s.k * 0.75 + (s.look?.x ?? 0) * 0.9, 0.18);
    paths.forEach(({ curve, tube, dot, full }, i) => {
      const q = mod(s.t * 0.26 + rnd(363, i), 1);
      const head = ease.inOutCubic(clamp(q / 0.62));
      const tail = ease.inOutCubic(clamp((q - 0.42) / 0.58));
      const seg = 48;
      const from = Math.floor((full * tail) / seg) * seg;
      tube.geometry.setDrawRange(from, Math.max(0, Math.floor((full * head) / seg) * seg - from));
      curve.getPoint(head, dot.position);
      dot.scale.setScalar(Math.max(0.001, 1 - tail));
    });
    moons.forEach((m, i) => {
      const a = s.t * (i ? 0.22 : 0.15) + i * 2.6 + s.k * 0.5;
      m.position.set(Math.cos(a) * w * 0.86, h * (tall ? 0.8 : 0.74) + Math.sin(a) * h * 0.1, -2 + Math.sin(a) * 2);
    });
  };
}

/* --------------------------------------------------------------- alpona */

function alpona({ scene, cam, colors, shape }: Tools): (s: Shot) => void {
  const [earth, relief, gold, red] = colors;
  const wall = new Mesh(new PlaneGeometry(90, 90), new MeshStandardMaterial({ color: earth, roughness: 0.96 }));
  wall.position.z = -0.35;
  wall.receiveShadow = true;
  const sun = new DirectionalLight("#fff0dc", 3.3);
  sun.position.set(-11, 10, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0009;
  scene.add(wall, sun, new HemisphereLight("#ffffff", earth, 1));
  const petal = shape("petal");
  const paints = [relief, gold, red, relief].map((color) => new MeshStandardMaterial({ color, roughness: 0.9 }));
  // Rings of petals. The inner ones share the colour of the wall and only show through their shadow.
  const hush = new MeshStandardMaterial({ color: shade(earth, 0.015), roughness: 0.96 });
  const spec = [
    { r: 1.5, n: 8, size: 1.5, m: hush }, { r: 2.9, n: 14, size: 1.35, m: hush }, { r: 4.3, n: 20, size: 1.5, m: hush },
    { r: 5.75, n: 28, size: 1.25, m: paints[0] }, { r: 7, n: 24, size: 1.75, m: paints[2] }, { r: 8.5, n: 36, size: 1.4, m: paints[1] }, { r: 9.95, n: 34, size: 1.9, m: paints[0] }, { r: 11.7, n: 48, size: 1.6, m: paints[2] },
  ];
  const rings = spec.map((q) => {
    const mesh = new InstancedMesh(petal, q.m, q.n);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return { ...q, mesh };
  });
  const bead = new SphereGeometry(0.17, 20, 14);
  const beads = [[5.05, 56], [9.2, 72], [10.9, 88]].map(([r, n], i) => {
    const mesh = new InstancedMesh(bead, paints[i % 2 ? 0 : 1], n);
    mesh.castShadow = true;
    scene.add(mesh);
    return { r, n, mesh };
  });
  cam.fov = 40;
  const tilt = new Quaternion();
  return (s) => {
    const tall = cam.aspect < 1;
    const dist = tall ? 24 : 21;
    cam.position.set(Math.sin(s.k * 1.3) * 3 + (s.look?.x ?? 0) * 6, -2.4 + Math.sin(s.t * 0.2) * 0.5 - (s.look?.y ?? 0) * 5, dist);
    cam.lookAt(0, 0, 0);
    // In a tall frame the pattern is an oval, so the painted rings frame the words above and below.
    const sy = tall ? 1.24 : 1;
    const sx = tall ? 1 : 1.66;
    const place = (mesh: InstancedMesh, i: number, a: number, r: number, size: number, bloom: number, flat: number) => {
      P.set(Math.sin(a) * r * sx, Math.cos(a) * r * sy, 0);
      Q.setFromAxisAngle(Z, -Math.atan2(Math.sin(a) * sx, Math.cos(a) * sy));
      tilt.setFromAxisAngle(X, (1 - bloom) * 1.2 + flat);
      M.compose(P, Q.multiply(tilt), S.setScalar(Math.max(0.0001, size * bloom)));
      mesh.setMatrixAt(i, M);
    };
    rings.forEach(({ mesh, r, n, size }, j) => {
      const turn = s.t * 0.05 * (j % 2 ? 1 : -1) + s.k * 0.3 * (j % 2 ? 1 : -1);
      for (let i = 0; i < n; i++) {
        const bloom = ease.outBack(clamp((s.t + 0.75 - j * 0.09 - (i / n) * 0.35) / 0.8));
        place(mesh, i, (i / n) * Math.PI * 2 + turn, r, size * 0.0105, bloom, 0.12 + 0.1 * Math.sin(s.t * 1.1 + i * 0.9 + j));
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
    beads.forEach(({ mesh, r, n }, j) => {
      const turn = s.t * 0.07 * (j % 2 ? -1 : 1);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + turn;
        const up = ease.outBack(clamp((s.t + 0.6 - j * 0.1 - (i / n) * 0.4) / 0.7));
        P.set(Math.sin(a) * r * sx, Math.cos(a) * r * sy, 0);
        mesh.setMatrixAt(i, M.compose(P, Q.identity(), S.setScalar(Math.max(0.0001, up))));
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
}

/* --------------------------------------------------------------- common */

export function buildWorld(kind: WorldKind, colors: string[], env: EnvMaker, shape: ShapeMaker): World {
  const scene = new Scene();
  const cam = new PerspectiveCamera(42, 1, 0.1, 200);
  cam.position.z = 12;
  const tools: Tools = { scene, cam, colors, env, shape };
  let camera: Camera = cam;
  let run: (s: Shot) => void;
  if (kind === "city") {
    const made = city(tools);
    camera = made.camera;
    run = made.update;
  } else run = { balloons, liquid, toys, tunnel, stage, planet, alpona, bubbles, ribbon, ocean, village, arcade, fireworks }[kind](tools);
  return {
    scene,
    camera,
    update(s) {
      cam.aspect = s.W / s.H;
      run(s);
      if (camera === cam) cam.updateProjectionMatrix();
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as Mesh;
        if (o instanceof InstancedMesh) o.dispose();
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        mats.forEach((x) => x.dispose());
        // Traced shapes are shared between worlds and stay in the engine's own cache.
        if (m.geometry && !(m.geometry.userData.shared)) m.geometry.dispose();
      });
    },
  };
}
