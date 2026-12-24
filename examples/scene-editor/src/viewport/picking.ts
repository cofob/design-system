import { placeObjects } from "../scene/animation";
import {
  add,
  cross,
  dot,
  invert,
  scaleBy,
  subtract,
  transformDirection,
  transformPoint,
  translationOf,
} from "../scene/math";
import { isLight, isMesh, type Scene, type Vec3 } from "../scene/types";
import { intersectPlane, type Ray, type View } from "./camera";
import { geometryOf, type Geometry } from "./geometry";

export interface Hit {
  id: string;
  point: Vec3;
}

/** Radius of the symbol of a light in pixels. */
export const LIGHT_RADIUS = 10;

function hitBounds({ origin, direction }: Ray): boolean {
  let near = -Infinity;
  let far = Infinity;
  for (let axis = 0; axis < 3; axis += 1) {
    // The torus is a little larger than one unit.
    const [a, b] = [-0.65, 0.65].map((side) => (side - origin[axis]!) / (direction[axis]! || 1e-9)) as [
      number,
      number,
    ];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far && far >= 0;
}

/** Möller–Trumbore for all triangles. The direction is not normalized, so the distance is right in world space. */
function hitTriangles({ origin, direction }: Ray, { vertices, triangles }: Geometry): number {
  const at = (index: number): Vec3 => [
    vertices[index * 6]!,
    vertices[index * 6 + 1]!,
    vertices[index * 6 + 2]!,
  ];
  let nearest = Infinity;
  for (let index = 0; index < triangles.length; index += 3) {
    const a = at(triangles[index]!);
    const ab = subtract(at(triangles[index + 1]!), a);
    const ac = subtract(at(triangles[index + 2]!), a);
    const p = cross(direction, ac);
    const determinant = dot(ab, p);
    if (Math.abs(determinant) < 1e-12) continue;
    const fromA = subtract(origin, a);
    const u = dot(fromA, p) / determinant;
    if (u < 0 || u > 1) continue;
    const q = cross(fromA, ab);
    const v = dot(direction, q) / determinant;
    if (v < 0 || u + v > 1) continue;
    const distance = dot(ac, q) / determinant;
    if (distance > 0 && distance < nearest) nearest = distance;
  }
  return nearest;
}

/** The nearest visible object at a position of the canvas. Lights win, because their symbol is on top. */
export function pick(scene: Scene, frame: number, view: View, x: number, y: number): Hit | null {
  const ray = view.ray(x, y);
  let nearest = Infinity;
  let result: Hit | null = null;
  for (const { object, world, visible } of placeObjects(scene, frame).values()) {
    if (!visible) continue;
    if (isLight(object.kind)) {
      const symbol = view.project(translationOf(world));
      if (symbol && Math.hypot(symbol[0] - x, symbol[1] - y) <= LIGHT_RADIUS)
        return { id: object.id, point: translationOf(world) };
    }
    if (!isMesh(object.kind)) continue;
    const inverse = invert(world);
    const local = {
      origin: transformPoint(inverse, ray.origin),
      direction: transformDirection(inverse, ray.direction),
    };
    if (!hitBounds(local)) continue;
    const distance = hitTriangles(local, geometryOf(object));
    if (distance < nearest) {
      nearest = distance;
      result = { id: object.id, point: add(ray.origin, scaleBy(ray.direction, distance)) };
    }
  }
  return result;
}

/** The point of the scene under the pointer: on an object, or on the ground. */
export function pointAt(scene: Scene, frame: number, view: View, x: number, y: number): Vec3 | null {
  const hit = pick(scene, frame, view, x, y);
  if (hit) return hit.point;
  const { forward, camera } = view;
  const side = camera.orthographic && Math.abs(forward[1]) < 0.02;
  return intersectPlane(view.ray(x, y), side ? camera.target : [0, 0, 0], side ? forward : [0, 1, 0]);
}

/** Objects whose center is inside a rectangle of the canvas. */
export function pickInside(
  scene: Scene,
  frame: number,
  view: View,
  [x1, y1]: readonly [number, number],
  [x2, y2]: readonly [number, number],
): string[] {
  return [...placeObjects(scene, frame).values()]
    .filter(({ object, visible, world }) => {
      const center =
        visible && !object.locked && object.kind !== "group" && view.project(translationOf(world));
      return (
        center &&
        center[0] >= Math.min(x1, x2) &&
        center[0] <= Math.max(x1, x2) &&
        center[1] >= Math.min(y1, y2) &&
        center[1] <= Math.max(y1, y2)
      );
    })
    .map(({ object }) => object.id);
}
