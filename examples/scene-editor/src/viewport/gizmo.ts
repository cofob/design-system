import { placeObjects, valueAt } from "../scene/animation";
import {
  add,
  axisOf,
  cross,
  decompose,
  dot,
  identity,
  invert,
  multiply,
  multiplyParts,
  normalize,
  scaleBy,
  subtract,
  tidyVector,
  translationOf,
  type Mat4,
} from "../scene/math";
import { isLocked, topLevel } from "../scene/tree";
import type { Scene, Vec3 } from "../scene/types";
import { withTransform } from "../store/actions";
import type { EditorState, Tool } from "../store/store";
import { intersectPlane, type Ray, type View } from "./camera";

export type Handle = "x" | "y" | "z" | "xy" | "yz" | "xz" | "all";
type Axes = readonly [Vec3, Vec3, Vec3];

export interface Gizmo {
  tool: Exclude<Tool, "select">;
  origin: Vec3;
  axes: Axes;
  /** Length of an axis in the scene. */
  size: number;
}

/** Length of an axis on the screen. */
const SIZE = 78;
const CIRCLE_STEPS = 48;
export const planeHandles: readonly { handle: Handle; axes: readonly [number, number]; normal: number }[] = [
  { handle: "xy", axes: [0, 1], normal: 2 },
  { handle: "yz", axes: [1, 2], normal: 0 },
  { handle: "xz", axes: [0, 2], normal: 1 },
];
const axisHandles = ["x", "y", "z"] as const;
/** Where the square of a plane handle begins and ends on its axes. */
const PLANE = [0.24, 0.46] as const;

const editable = (scene: Scene, selection: readonly string[]) =>
  topLevel(scene, selection).filter((object) => !isLocked(scene, object));

export function createGizmo(state: EditorState, view: View): Gizmo | null {
  const { scene, selection, tool, space, frame } = state;
  const active = selection.at(-1);
  if (tool === "select" || !active || editable(scene, selection).length === 0) return null;
  const world = placeObjects(scene, frame).get(active)?.world;
  if (!world) return null;
  const origin = translationOf(world);
  if (!view.project(origin)) return null;
  // An object has one scale for each of its own axes, so scaling is always local.
  const local = space === "local" || tool === "scale";
  const axes = (local
    ? [0, 1, 2].map((axis) => normalize(axisOf(world, axis)))
    : [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ]) as unknown as Axes;
  return { tool, origin, axes, size: view.pixelSize(origin) * Math.min(SIZE, view.rect.height * 0.28) };
}

export const axisEnd = ({ origin, axes, size }: Gizmo, axis: number): Vec3 =>
  add(origin, scaleBy(axes[axis]!, size));

export function planeCorners({ origin, axes, size }: Gizmo, [a, b]: readonly [number, number]): Vec3[] {
  const [near, far] = PLANE;
  return [
    [near, near],
    [far, near],
    [far, far],
    [near, far],
  ].map(([u, v]) => add(origin, add(scaleBy(axes[a]!, u! * size), scaleBy(axes[b]!, v! * size))));
}

/** Points of the circle around an axis. Only the half that looks at the camera is returned. */
export function circlePoints({ origin, axes, size }: Gizmo, axis: number, view: View): Vec3[][] {
  const [u, v] = [axes[(axis + 1) % 3]!, axes[(axis + 2) % 3]!];
  const toCamera = view.camera.orthographic
    ? scaleBy(view.forward, -1)
    : normalize(subtract(view.eye, origin));
  const parts: Vec3[][] = [[]];
  for (let step = 0; step <= CIRCLE_STEPS; step += 1) {
    const angle = (step / CIRCLE_STEPS) * Math.PI * 2;
    const offset = add(scaleBy(u, Math.cos(angle)), scaleBy(v, Math.sin(angle)));
    if (dot(offset, toCamera) > -0.08) parts.at(-1)!.push(add(origin, scaleBy(offset, size)));
    else if (parts.at(-1)!.length > 0) parts.push([]);
  }
  return parts.filter((part) => part.length > 1);
}

function segmentDistance(
  x: number,
  y: number,
  a: readonly [number, number],
  b: readonly [number, number],
): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const along = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - along * dx, y - a[1] - along * dy);
}

/** The handle under the pointer. `reach` is larger for a finger. */
export function handleAt(gizmo: Gizmo, view: View, x: number, y: number, reach: number): Handle | null {
  const origin = view.project(gizmo.origin)!;
  if (gizmo.tool !== "rotate" && Math.hypot(x - origin[0], y - origin[1]) < reach) return "all";
  if (gizmo.tool === "move")
    for (const { handle, axes, normal } of planeHandles) {
      if (Math.abs(dot(gizmo.axes[normal]!, view.forward)) < 0.15) continue;
      const corners = planeCorners(gizmo, axes).map((corner) => view.project(corner));
      if (corners.every((corner) => corner !== null) && isInside(x, y, corners)) return handle;
    }
  let nearest: Handle | null = null;
  let distance = reach;
  axisHandles.forEach((handle, axis) => {
    const lines =
      gizmo.tool === "rotate" ? circlePoints(gizmo, axis, view) : [[gizmo.origin, axisEnd(gizmo, axis)]];
    for (const line of lines)
      for (let index = 1; index < line.length; index += 1) {
        const [a, b] = [view.project(line[index - 1]!), view.project(line[index]!)];
        const found = a && b ? segmentDistance(x, y, a, b) : Infinity;
        if (found < distance) {
          distance = found;
          nearest = handle;
        }
      }
  });
  return nearest;
}

function isInside(x: number, y: number, corners: readonly (readonly [number, number])[]): boolean {
  const sides = corners.map((a, index) => {
    const b = corners[(index + 1) % corners.length]!;
    return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0;
  });
  return sides.every((side) => side === sides[0]);
}

const snapTo = (value: number, step: number) => (step > 0 ? Math.round(value / step) * step : value);

/** Position on a line that is nearest to a ray. */
function alongAxis(ray: Ray, origin: Vec3, axis: Vec3): number {
  const between = subtract(origin, ray.origin);
  const slope = dot(axis, ray.direction);
  const denominator = 1 - slope * slope;
  if (denominator < 1e-4) return 0;
  return (slope * dot(ray.direction, between) - dot(axis, between)) / denominator;
}

export interface GizmoDrag {
  handle: Handle;
  /** Returns the changed scene and a text for the person, for example `X +0.25`. */
  update: (x: number, y: number, snapping: boolean) => { scene: Scene; text: string };
}

export function startDrag(
  state: EditorState,
  gizmo: Gizmo,
  handle: Handle,
  view: View,
  startX: number,
  startY: number,
): GizmoDrag {
  const { scene, selection, frame, snap } = state;
  const placed = placeObjects(scene, frame);
  const objects = editable(scene, selection);
  const { origin, axes, tool } = gizmo;
  const axis = axisHandles.indexOf(handle as "x");
  const plane = planeHandles.find((entry) => entry.handle === handle);
  const startRay = view.ray(startX, startY);

  /** Changes the world matrix of each object and writes the result back to its own values. */
  const applyWorld = (change: (world: Mat4) => Mat4, properties: readonly ("position" | "rotation")[]) =>
    objects.reduce((next, object) => {
      const world = change(placed.get(object.id)!.world);
      const parent = object.parent ? placed.get(object.parent)!.world : undefined;
      const local = decompose(parent ? multiply(invert(parent), world) : world);
      return properties.reduce(
        (result, property) => withTransform(result, object.id, property, local[property], state),
        next,
      );
    }, scene);

  function move(x: number, y: number, step: number) {
    const ray = view.ray(x, y);
    let offset: Vec3 = [0, 0, 0];
    let text = "";
    if (axis >= 0) {
      const distance = snapTo(
        alongAxis(ray, origin, axes[axis]!) - alongAxis(startRay, origin, axes[axis]!),
        step,
      );
      offset = scaleBy(axes[axis]!, distance);
      text = `${handle.toUpperCase()} ${signed(distance)}`;
    } else {
      const normal = plane ? axes[plane.normal]! : view.forward;
      const [from, to] = [intersectPlane(startRay, origin, normal), intersectPlane(ray, origin, normal)];
      if (from && to) {
        const moved = subtract(to, from);
        const parts = axes.map((direction) => snapTo(dot(moved, direction), step));
        offset = axes.reduce<Vec3>(
          (sum, direction, index) => add(sum, scaleBy(direction, parts[index]!)),
          [0, 0, 0],
        );
        text = parts
          .flatMap((part, index) =>
            !plane || plane.axes.includes(index) ? [`${"XYZ"[index]!} ${signed(part)}`] : [],
          )
          .join("  ");
      }
    }
    const change = (world: Mat4) => {
      const moved = world.slice();
      moved.set(add(translationOf(world), offset), 12);
      return moved;
    };
    return { scene: applyWorld(change, ["position"]), text };
  }

  function rotate(x: number, y: number, step: number) {
    const direction = axes[axis]!;
    const [u, v] = [axes[(axis + 1) % 3]!, axes[(axis + 2) % 3]!];
    const angleOf = (ray: Ray) => {
      const point = intersectPlane(ray, origin, direction);
      return point ? Math.atan2(dot(subtract(point, origin), v), dot(subtract(point, origin), u)) : null;
    };
    const [from, to] = [angleOf(startRay), angleOf(view.ray(x, y))];
    // A circle that is seen from the side has no useful angle. The distance on the screen replaces it.
    const fromSide = Math.abs(dot(direction, view.forward)) < 0.2;
    const degrees =
      fromSide || from === null || to === null
        ? (x - startX + startY - y) * 0.5
        : ((((to - from) * 180) / Math.PI + 540) % 360) - 180;
    const angle = snapTo(degrees, step);
    const turn = rotationAround(direction, (angle * Math.PI) / 180);
    const change = (world: Mat4) => {
      const turned = multiply(turn, world);
      turned.set(add(origin, transformBy(turn, subtract(translationOf(world), origin))), 12);
      return turned;
    };
    return {
      scene: applyWorld(change, ["position", "rotation"]),
      text: `${handle.toUpperCase()} ${signed(angle)}°`,
    };
  }

  function scale(x: number, y: number, step: number) {
    const start = axis >= 0 ? alongAxis(startRay, origin, axes[axis]!) : 0;
    const raw =
      axis >= 0
        ? alongAxis(view.ray(x, y), origin, axes[axis]!) / (Math.abs(start) < 1e-4 ? 1 : start)
        : Math.exp((x - startX + startY - y) / 150);
    const factor = Math.max(0.01, snapTo(raw, step));
    const factors = [0, 1, 2].map((index) => (axis < 0 || index === axis ? factor : 1)) as unknown as Vec3;
    const changed = objects.reduce((next, object) => {
      const current = valueAt(scene, object, "scale", frame);
      return withTransform(next, object.id, "scale", tidyVector(multiplyParts(current, factors)), state);
    }, scene);
    return { scene: changed, text: `${axis < 0 ? "All" : handle.toUpperCase()} ×${factor.toFixed(2)}` };
  }

  const run = { move, rotate, scale }[tool];
  return { handle, update: (x, y, snapping) => run(x, y, snapping ? snap[tool] : 0) };
}

const signed = (value: number) => `${value < 0 ? "−" : "+"}${Math.abs(value).toFixed(2)}`;

const transformBy = (m: Mat4, vector: Vec3): Vec3 =>
  [0, 1, 2].reduce<Vec3>((sum, column) => add(sum, scaleBy(axisOf(m, column), vector[column]!)), [0, 0, 0]);

function rotationAround(axis: Vec3, angle: number): Mat4 {
  const result = identity();
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  for (let column = 0; column < 3; column += 1) {
    const unit = [0, 1, 2].map((index) => (index === column ? 1 : 0)) as unknown as Vec3;
    const along = scaleBy(axis, dot(axis, unit) * (1 - cos));
    result.set(add(add(scaleBy(unit, cos), scaleBy(cross(axis, unit), sin)), along), column * 4);
  }
  return result;
}
