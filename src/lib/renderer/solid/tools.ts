import { Color, Matrix4, Quaternion, Vector3, type BufferGeometry, type Camera, type Object3D, type PerspectiveCamera, type Scene, type Texture } from "three";
import type { SolidShot } from "./engine";

/** What the 3D worlds share. */
export interface World {
  scene: Scene;
  camera: Camera;
  /** Places everything for one moment. The same moment always gives the same picture. */
  update(shot: SolidShot & { k: number }): void;
  dispose(): void;
}
export type EnvMaker = (lights: [number, number, number, number, string, number][], base: [string, string]) => Texture;
export type ShapeMaker = (name: "star" | "heart" | "moon" | "cloud" | "bolt" | "petal") => BufferGeometry;
export type Shot = SolidShot & { k: number };
export interface Tools {
  scene: Scene;
  cam: PerspectiveCamera;
  colors: string[];
  env: EnvMaker;
  shape: ShapeMaker;
}

export const SOFT: [number, number, number, number, string, number][] = [[0.6, 1, 26, 18, "#ffffff", 4.5], [-1.5, 0.35, 16, 30, "#ffffff", 2.4], [2.2, 0, 12, 24, "#ffffff", 1.2]];
export const shade = (c: string, by: number) => `#${new Color(c).offsetHSL(0, 0, by).getHexString()}`;
export const M = new Matrix4();
export const P = new Vector3();
export const Q = new Quaternion();
export const S = new Vector3();
export const X = new Vector3(1, 0, 0);
export const Y = new Vector3(0, 1, 0);
export const Z = new Vector3(0, 0, 1);

/** Half of what the camera sees at depth z, so things can be placed by their spot on the screen. */
export function reach(cam: PerspectiveCamera, z: number): [number, number] {
  const h = Math.tan((cam.fov * Math.PI) / 360) * (cam.position.z - z);
  return [h * cam.aspect, h];
}
export const nudge = (o: Object3D, { t, k, power, look }: Shot, amount = 1) => {
  o.rotation.y = (Math.sin(k * 1.35) * 0.22 + Math.sin(t * 0.23) * 0.05 * power) * amount + (look?.x ?? 0) * 0.28;
  o.rotation.x = Math.sin(t * 0.19 + 1) * 0.025 * power * amount + (look?.y ?? 0) * 0.14;
};
