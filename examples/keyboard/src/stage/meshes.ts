import type { ProfileId } from "../config/options";
import { offsetHull, type Point } from "../layout/layout";
import { cross, normalize, subtract, type Vec3 } from "./math";

export interface Mesh {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
}

type Ring = Vec3[];

/**
 * Connects rings of points with the same length. Rings go counterclockwise from above and follow the surface from the
 * bottom to the top. A ring that is there two times makes a sharp edge.
 */
function loft(rings: Ring[]): Mesh {
  const count = rings[0].length;
  const indices: number[] = [];
  for (let ring = 0; ring < rings.length - 1; ring++)
    for (let index = 0; index < count; index++) {
      const a = ring * count + index;
      const b = ring * count + ((index + 1) % count);
      indices.push(a, b, b + count, a, b + count, a + count);
    }
  return withNormals(rings.flat(), indices);
}

function withNormals(points: Vec3[], indices: number[]): Mesh {
  const normals = points.map((): Vec3 => [0, 0, 0]);
  for (let index = 0; index < indices.length; index += 3) {
    const corners = indices.slice(index, index + 3);
    const [a, b, c] = corners.map((corner) => points[corner]);
    const face = cross(subtract(b, a), subtract(c, a));
    for (const corner of corners) for (let axis = 0; axis < 3; axis++) normals[corner][axis] += face[axis];
  }
  return {
    positions: new Float32Array(points.flat()),
    normals: new Float32Array(normals.flatMap(normalize)),
    indices: new Uint32Array(indices),
  };
}

export function merge(...meshes: Mesh[]): Mesh {
  const indices: number[] = [];
  let offset = 0;
  for (const mesh of meshes) {
    for (const index of mesh.indices) indices.push(index + offset);
    offset += mesh.positions.length / 3;
  }
  return {
    positions: new Float32Array(meshes.flatMap(({ positions }) => [...positions])),
    normals: new Float32Array(meshes.flatMap(({ normals }) => [...normals])),
    indices: new Uint32Array(indices),
  };
}

export function move(mesh: Mesh, x: number, y: number, z: number): Mesh {
  const offset = [x, y, z];
  return { ...mesh, positions: mesh.positions.map((value, index) => value + offset[index % 3]) };
}

const EDGE_STEPS = 6;
const CORNER_STEPS = 6;

function roundedRectangle(halfWidth: number, halfDepth: number, radius: number): Point[] {
  const points: Point[] = [];
  const corners = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ];
  corners.forEach(([sx, sz], corner) => {
    for (let step = 0; step <= CORNER_STEPS; step++) {
      const angle = ((corner + step / CORNER_STEPS) * Math.PI) / 2;
      points.push({
        x: sx * (halfWidth - radius) + Math.cos(angle) * radius,
        z: -sz * (halfDepth - radius) - Math.sin(angle) * radius,
      });
    }
    const from = points.at(-1)!;
    const [nx, nz] = corners[(corner + 1) % 4];
    const nextAngle = ((corner + 1) * Math.PI) / 2;
    const to = {
      x: nx * (halfWidth - radius) + Math.cos(nextAngle) * radius,
      z: -nz * (halfDepth - radius) - Math.sin(nextAngle) * radius,
    };
    for (let step = 1; step < EDGE_STEPS; step++) {
      const t = step / EDGE_STEPS;
      points.push({ x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t });
    }
  });
  return points;
}

/** A solid with rounded corners. Each level is [halfWidth, halfDepth, radius, y]. */
export function roundedBox(levels: [number, number, number, number][]): Mesh {
  const rings = levels.map(([width, depth, radius, y]) =>
    roundedRectangle(width, depth, radius).map(({ x, z }): Vec3 => [x, y, z]),
  );
  const [first, last] = [rings[0], rings.at(-1)!];
  const center = (y: number): Ring => first.map(() => [0, y, 0]);
  return loft([
    center(levels[0][3]),
    first,
    ...rings.flatMap((ring) => [ring, ring]),
    last,
    center(levels.at(-1)![3]),
  ]);
}

export function cylinder(radius: number, bottom: number, top: number, bevel = 0.4, sides = 40): Mesh {
  const ring = (r: number, y: number): Ring =>
    Array.from({ length: sides }, (_, index) => {
      const angle = (index / sides) * 2 * Math.PI;
      return [Math.cos(angle) * r, y, -Math.sin(angle) * r];
    });
  return loft([
    ring(0, bottom),
    ring(radius, bottom),
    ring(radius, bottom),
    ring(radius, top - bevel),
    ring(radius, top - bevel),
    ring(radius - bevel, top),
    ring(radius - bevel, top),
    ring(0, top),
  ]);
}

interface KeycapShape {
  height: number;
  /** Half size of the top. */
  width: number;
  depth: number;
  radius: number;
  dish: number;
  round: boolean;
  /** Rise of the top per millimeter to the user. */
  tilt: number;
}

export const BASE_SIZE = 9.05;

function getKeycapShape(profile: ProfileId, row: number): KeycapShape {
  if (profile === "flat")
    return { height: 4.4, width: 8.3, depth: 8.3, radius: 2.2, dish: 0.35, round: true, tilt: 0 };
  if (profile === "uniform")
    return { height: 7.4, width: 6.5, depth: 6.5, radius: 2.6, dish: 0.9, round: true, tilt: 0 };
  const [height, tilt] = [
    [9.6, 0.16],
    [8.6, 0.08],
    [7.7, 0],
    [8.1, -0.12],
    [8.1, -0.12],
  ][row];
  return { height, width: 6.1, depth: 7, radius: 1.9, dish: 0.75, round: false, tilt };
}

/** The bottom of the keycap is at y = 0. */
export function createKeycap(profile: ProfileId, row: number): Mesh {
  const shape = getKeycapShape(profile, row);
  const top = (x: number, z: number) => {
    const across = (x / shape.width) ** 2;
    const along = shape.round ? (z / shape.depth) ** 2 : 0;
    return shape.height + shape.tilt * z + shape.dish * (Math.min(1.2, across + along) - 1);
  };
  const ring = (t: number, inset = 0): Ring => {
    // The side curves a little to the inside.
    const s = Math.sin((t * Math.PI) / 2) * 0.35 + t * 0.65;
    const width = BASE_SIZE + (shape.width - BASE_SIZE) * s - inset;
    const depth = BASE_SIZE + (shape.depth - BASE_SIZE) * s - inset;
    const radius = 1 + (shape.radius - 1) * t - inset * 0.4;
    return roundedRectangle(width, depth, radius).map(({ x, z }) => [x, top(x, z) * t, z]);
  };
  const rings: Ring[] = [ring(0)];
  for (const t of [0.15, 0.35, 0.55, 0.75, 0.88, 0.95]) rings.push(ring(t));
  const rim = ring(1);
  const edge = (inset: number, drop: number) => ring(1, inset).map(([x, y, z]): Vec3 => [x, y - drop, z]);
  // A small round edge between the side and the top.
  rings.push(edge(0, 0.42), edge(0.07, 0.2), edge(0.22, 0.05), edge(0.45, 0));
  for (const scale of [0.85, 0.65, 0.45, 0.25, 0.1, 0])
    rings.push(rim.map(([x, , z]) => [x * scale, top(x * scale, z * scale), z * scale]));
  return loft(rings);
}

/** A solid with the outline of one half. Each level is [distance from the hull, y]. */
export function createSlab(hull: Point[], center: Point, levels: [number, number][]): Mesh {
  const middle = (y: number): Ring => offsetHull(hull, 0).map(() => [center.x, y, center.z]);
  const rings = levels.flatMap(([distance, y]) => {
    const ring = offsetHull(hull, distance).map(({ x, z }): Vec3 => [x, y, z]);
    return [ring, ring];
  });
  return loft([middle(levels[0][1]), ...rings, middle(levels.at(-1)![1])]);
}

/** A tube along points. `coil` adds turns around the path between two positions from 0 to 1. */
export function createTube(points: Vec3[], radius: number, sides = 10): Mesh {
  const rings: Ring[] = [];
  let normal: Vec3 = [0, 1, 0];
  points.forEach((point, index) => {
    const direction = normalize(
      subtract(points[Math.min(points.length - 1, index + 1)], points[Math.max(0, index - 1)]),
    );
    const side = normalize(cross(direction, normal));
    normal = cross(side, direction);
    rings.push(
      Array.from({ length: sides }, (_, step) => {
        const angle = (step / sides) * 2 * Math.PI;
        const [c, s] = [Math.cos(angle) * radius, -Math.sin(angle) * radius];
        return point.map((value, axis) => value + side[axis] * c + normal[axis] * s) as Vec3;
      }),
    );
  });
  const cap = (point: Vec3): Ring => rings[0].map(() => point);
  return loft([cap(points[0]), ...rings, cap(points.at(-1)!)]);
}

/** Points on a smooth curve through the given points. */
export function smoothPath(points: Vec3[], steps: number): Vec3[] {
  const result: Vec3[] = [];
  for (let index = 0; index < points.length - 1; index++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(
      (offset) => points[Math.min(points.length - 1, Math.max(0, index + offset))],
    );
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      result.push(
        p1.map((value, axis) => {
          const [a, b, c, d] = [p0[axis], value, p2[axis], p3[axis]];
          return (
            0.5 *
            (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
          );
        }) as Vec3,
      );
    }
  }
  return [...result, points.at(-1)!];
}
