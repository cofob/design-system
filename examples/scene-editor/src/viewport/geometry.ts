import type { MeshKind, SceneObject, Vec3 } from "../scene/types";
import { normalize } from "../scene/math";

export interface Geometry {
  /** Position and normal of each vertex, 6 numbers. */
  vertices: Float32Array;
  triangles: Uint32Array;
  lines: Uint32Array;
}

type Point = { position: Vec3; normal: Vec3 };

/** Joins surfaces that are grids of `columns` × `rows` cells. The lines follow the grid without diagonals. */
class Builder {
  private vertices: number[] = [];
  private triangles: number[] = [];
  private lines: number[] = [];

  surface(columns: number, rows: number, at: (u: number, v: number) => Point): this {
    const start = this.vertices.length / 6;
    for (let row = 0; row <= rows; row += 1)
      for (let column = 0; column <= columns; column += 1) {
        const { position, normal } = at(column / columns, row / rows);
        this.vertices.push(...position, ...normal);
      }
    const index = (column: number, row: number) => start + row * (columns + 1) + column;
    for (let row = 0; row <= rows; row += 1)
      for (let column = 0; column <= columns; column += 1) {
        if (column < columns) this.lines.push(index(column, row), index(column + 1, row));
        if (row < rows) this.lines.push(index(column, row), index(column, row + 1));
        if (column < columns && row < rows) {
          const [a, b, c, d] = [
            index(column, row),
            index(column + 1, row),
            index(column + 1, row + 1),
            index(column, row + 1),
          ];
          this.triangles.push(a, b, c, a, c, d);
        }
      }
    return this;
  }

  build = (): Geometry => ({
    vertices: new Float32Array(this.vertices),
    triangles: new Uint32Array(this.triangles),
    lines: new Uint32Array(this.lines),
  });
}

const TURN = Math.PI * 2;

function disc(builder: Builder, segments: number, y: number): Builder {
  return builder.surface(segments, 1, (u, v) => ({
    position: [(Math.sin(u * TURN) * v) / 2, y, (Math.cos(u * TURN) * v) / 2],
    normal: [0, Math.sign(y), 0],
  }));
}

function box(): Geometry {
  const builder = new Builder();
  for (let axis = 0; axis < 3; axis += 1)
    for (const side of [-0.5, 0.5])
      builder.surface(1, 1, (u, v) => {
        const position: [number, number, number] = [0, 0, 0];
        const normal: [number, number, number] = [0, 0, 0];
        position[axis] = side;
        normal[axis] = side * 2;
        position[(axis + 1) % 3] = u - 0.5;
        position[(axis + 2) % 3] = v - 0.5;
        return { position, normal };
      });
  return builder.build();
}

const shapes: Record<MeshKind, (segments: number) => Geometry> = {
  box,
  plane: () =>
    new Builder().surface(1, 1, (u, v) => ({ position: [u - 0.5, 0, v - 0.5], normal: [0, 1, 0] })).build(),
  sphere: (segments) =>
    new Builder()
      .surface(segments, Math.max(2, Math.round(segments / 2)), (u, v) => {
        const ring = Math.sin(v * Math.PI);
        const normal: Vec3 = [Math.sin(u * TURN) * ring, Math.cos(v * Math.PI), Math.cos(u * TURN) * ring];
        return { position: [normal[0] / 2, normal[1] / 2, normal[2] / 2], normal };
      })
      .build(),
  cylinder: (segments) => {
    const builder = new Builder().surface(segments, 1, (u, v) => {
      const normal: Vec3 = [Math.sin(u * TURN), 0, Math.cos(u * TURN)];
      return { position: [normal[0] / 2, v - 0.5, normal[2] / 2], normal };
    });
    return disc(disc(builder, segments, -0.5), segments, 0.5).build();
  },
  cone: (segments) => {
    const builder = new Builder().surface(segments, 1, (u, v) => {
      const [x, z] = [Math.sin(u * TURN), Math.cos(u * TURN)];
      return { position: [(x * (1 - v)) / 2, v - 0.5, (z * (1 - v)) / 2], normal: normalize([x, 0.5, z]) };
    });
    return disc(builder, segments, -0.5).build();
  },
  torus: (segments) =>
    new Builder()
      .surface(segments, Math.max(3, Math.round(segments / 2)), (u, v) => {
        const [x, z] = [Math.sin(u * TURN), Math.cos(u * TURN)];
        const [out, up] = [Math.cos(v * TURN), Math.sin(v * TURN)];
        const radius = 0.5 + 0.14 * out;
        return { position: [x * radius, 0.14 * up, z * radius], normal: [x * out, up, z * out] };
      })
      .build(),
};

const cache = new Map<string, Geometry>();

export const geometryKey = ({ kind, segments }: SceneObject) => `${kind}-${segments ?? 0}`;

export function geometryOf(object: SceneObject): Geometry {
  const key = geometryKey(object);
  let geometry = cache.get(key);
  if (!geometry) {
    geometry = shapes[object.kind as MeshKind](object.segments ?? 0);
    cache.set(key, geometry);
  }
  return geometry;
}
