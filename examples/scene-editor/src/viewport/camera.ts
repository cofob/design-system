import {
  add,
  dot,
  invert,
  lookAt,
  multiply,
  normalize,
  orthographic,
  perspective,
  scaleBy,
  subtract,
  type Mat4,
} from "../scene/math";
import type { Vec3 } from "../scene/types";

export type CameraPreset = "front" | "back" | "right" | "left" | "top" | "bottom";

export interface Camera {
  target: Vec3;
  /** Degrees around the vertical axis. 0 looks from the front (+Z). */
  yaw: number;
  /** Degrees above the ground. */
  pitch: number;
  distance: number;
  orthographic: boolean;
}

export const presetAngles: Record<CameraPreset, { yaw: number; pitch: number }> = {
  front: { yaw: 0, pitch: 0 },
  back: { yaw: 180, pitch: 0 },
  right: { yaw: 90, pitch: 0 },
  left: { yaw: -90, pitch: 0 },
  top: { yaw: 0, pitch: 90 },
  bottom: { yaw: 0, pitch: -90 },
};

const camera = (yaw: number, pitch: number, orthographic: boolean, distance = 11): Camera => ({
  target: [0, 1, 0],
  yaw,
  pitch,
  distance,
  orthographic,
});

/** The first camera is the one of the single view. */
export const defaultCameras: readonly Camera[] = [
  camera(32, 22, false),
  camera(0, 90, true),
  camera(0, 0, true),
  camera(90, 0, true),
];

export function cameraName({ yaw, pitch, orthographic }: Camera): string {
  const turn = ((((yaw + 180) % 360) + 360) % 360) - 180;
  const preset = Object.entries(presetAngles).find(
    ([, angles]) =>
      Math.abs(angles.pitch - pitch) < 0.01 && Math.abs(Math.abs(angles.yaw - turn) % 360) < 0.01,
  );
  if (preset)
    return `${preset[0][0]!.toUpperCase()}${preset[0].slice(1)}${orthographic ? "" : ", perspective"}`;
  return orthographic ? "Orthographic" : "Perspective";
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Ray {
  origin: Vec3;
  direction: Vec3;
}

export const FIELD_OF_VIEW = (45 * Math.PI) / 180;

/** One camera on one part of the canvas, with the conversions between pixels and the scene. */
export class View {
  readonly eye: Vec3;
  readonly forward: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
  readonly matrix: Mat4;
  private readonly inverse: Mat4;

  constructor(
    readonly camera: Camera,
    readonly rect: Rect,
  ) {
    const yaw = (camera.yaw * Math.PI) / 180;
    const pitch = (camera.pitch * Math.PI) / 180;
    const back: Vec3 = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)];
    this.up = [-Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), -Math.sin(pitch) * Math.cos(yaw)];
    this.right = [Math.cos(yaw), 0, -Math.sin(yaw)];
    this.forward = scaleBy(back, -1);
    this.eye = add(camera.target, scaleBy(back, camera.distance));
    const aspect = rect.width / Math.max(1, rect.height);
    const half = camera.distance * Math.tan(FIELD_OF_VIEW / 2);
    const projection = camera.orthographic
      ? orthographic(half * aspect, half, -500, 1000)
      : perspective(FIELD_OF_VIEW, aspect, Math.max(0.02, camera.distance / 200), camera.distance * 20 + 200);
    this.matrix = multiply(projection, lookAt(this.eye, camera.target, this.up));
    this.inverse = invert(this.matrix);
  }

  /** Position on the canvas in CSS pixels, or null behind the camera. */
  project([x, y, z]: Vec3): readonly [number, number] | null {
    const m = this.matrix;
    const w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    if (w <= 0.001) return null;
    const { rect } = this;
    return [
      rect.x + (((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w + 1) / 2) * rect.width,
      rect.y + ((1 - (m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) / 2) * rect.height,
    ];
  }

  ray(x: number, y: number): Ray {
    const { rect } = this;
    const at = (depth: number): Vec3 => {
      const point = [((x - rect.x) / rect.width) * 2 - 1, 1 - ((y - rect.y) / rect.height) * 2, depth, 1];
      const [px, py, pz, w] = [0, 1, 2, 3].map((row) =>
        point.reduce((sum, value, column) => sum + value * this.inverse[column * 4 + row]!, 0),
      ) as [number, number, number, number];
      return [px / w, py / w, pz / w];
    };
    const origin = at(-1);
    return { origin, direction: normalize(subtract(at(1), origin)) };
  }

  /** Size of one pixel at a point of the scene. */
  pixelSize(point: Vec3): number {
    const depth = this.camera.orthographic
      ? this.camera.distance
      : Math.max(0.05, dot(subtract(point, this.eye), this.forward));
    return (2 * depth * Math.tan(FIELD_OF_VIEW / 2)) / this.rect.height;
  }

  contains(x: number, y: number): boolean {
    const { rect } = this;
    return x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
  }
}

/** Point where a ray meets a plane, or null if it does not. */
export function intersectPlane({ origin, direction }: Ray, point: Vec3, normal: Vec3): Vec3 | null {
  const slope = dot(direction, normal);
  if (Math.abs(slope) < 1e-6) return null;
  const distance = dot(subtract(point, origin), normal) / slope;
  return distance < 0 ? null : add(origin, scaleBy(direction, distance));
}
