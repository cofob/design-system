export type Vec3 = readonly [number, number, number];

export const meshKinds = ["box", "sphere", "cylinder", "cone", "torus", "plane"] as const;
export const lightKinds = ["directional", "point"] as const;
export type MeshKind = (typeof meshKinds)[number];
export type LightKind = (typeof lightKinds)[number];
export type ObjectKind = MeshKind | LightKind | "group";

export interface Light {
  color: string;
  intensity: number;
  /** Distance where the light of a point light ends. */
  range: number;
}

export interface SceneObject {
  id: string;
  name: string;
  kind: ObjectKind;
  parent: string | null;
  visible: boolean;
  locked: boolean;
  position: Vec3;
  /** Euler angles in degrees, applied in the order X, Y, Z. */
  rotation: Vec3;
  scale: Vec3;
  /** Material ID of a mesh. */
  material?: string;
  /** Number of sides of a round mesh. */
  segments?: number;
  light?: Light;
}

export interface Material {
  id: string;
  name: string;
  color: string;
  roughness: number;
  metalness: number;
  emission: number;
}

export type Easing = "linear" | "smooth" | "step";
export const easings: readonly Easing[] = ["smooth", "linear", "step"];

export interface Keyframe {
  frame: number;
  value: number;
  /** Change from this key to the next one. */
  easing: Easing;
}

export type Property = "position" | "rotation" | "scale";
export const properties: readonly Property[] = ["position", "rotation", "scale"];
export const axes = ["x", "y", "z"] as const;
export type Channel = `${Property}.${(typeof axes)[number]}`;
export const channels = properties.flatMap((property) => axes.map((axis): Channel => `${property}.${axis}`));

export interface Track {
  object: string;
  channel: Channel;
  /** Sorted by frame, with one key for each frame. */
  keys: readonly Keyframe[];
}

export interface Scene {
  name: string;
  /** Objects with the same parent are in the order of the tree. */
  objects: readonly SceneObject[];
  materials: readonly Material[];
  tracks: readonly Track[];
  ambient: { color: string; intensity: number };
  fps: number;
  /** Last frame. The first frame is 0. */
  length: number;
}

export const isLight = (kind: ObjectKind): kind is LightKind => kind === "directional" || kind === "point";
export const isMesh = (kind: ObjectKind): kind is MeshKind => (meshKinds as readonly string[]).includes(kind);

/** The shader has this number of light slots. */
export const MAX_LIGHTS = 12;
