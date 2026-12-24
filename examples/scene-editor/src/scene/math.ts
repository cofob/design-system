import type { Vec3 } from "./types";

/** Column-major 4×4 matrix, as in WebGL. */
export type Mat4 = Float32Array;

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subtract = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scaleBy = (a: Vec3, factor: number): Vec3 => [a[0] * factor, a[1] * factor, a[2] * factor];
export const multiplyParts = (a: Vec3, b: Vec3): Vec3 => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const normalize = (a: Vec3): Vec3 => scaleBy(a, 1 / (length(a) || 1));
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const replaceAt = (vector: Vec3, index: number, value: number): Vec3 =>
  vector.map((part, position) => (position === index ? value : part)) as unknown as Vec3;

/** Removes the noise of floating-point numbers from values that a person reads. */
export const tidy = (value: number, digits = 4) => Number(value.toFixed(digits)) + 0;
export const tidyVector = (vector: Vec3): Vec3 => [tidy(vector[0]), tidy(vector[1]), tidy(vector[2])];

export const identity = (): Mat4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const result = new Float32Array(16);
  for (let column = 0; column < 4; column += 1)
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let index = 0; index < 4; index += 1) sum += a[index * 4 + row]! * b[column * 4 + index]!;
      result[column * 4 + row] = sum;
    }
  return result;
}

const toRadians = Math.PI / 180;

/** Matrix of a rotation around X, then Y, then Z. */
export function rotationMatrix(degrees: Vec3): Mat4 {
  const [sx, sy, sz] = degrees.map((angle) => Math.sin(angle * toRadians)) as [number, number, number];
  const [cx, cy, cz] = degrees.map((angle) => Math.cos(angle * toRadians)) as [number, number, number];
  return new Float32Array([
    cy * cz,
    cy * sz,
    -sy,
    0,
    sx * sy * cz - cx * sz,
    sx * sy * sz + cx * cz,
    sx * cy,
    0,
    cx * sy * cz + sx * sz,
    cx * sy * sz - sx * cz,
    cx * cy,
    0,
    0,
    0,
    0,
    1,
  ]);
}

/** Reverses `rotationMatrix`. The columns of the matrix must have the length 1. */
export function rotationAngles(m: Mat4): Vec3 {
  const y = Math.asin(clamp(-m[2]!, -1, 1));
  const [x, z] =
    Math.abs(m[2]!) < 0.99999
      ? [Math.atan2(m[6]!, m[10]!), Math.atan2(m[1]!, m[0]!)]
      : [Math.atan2(-m[9]!, m[5]!), 0];
  return [x / toRadians, y / toRadians, z / toRadians];
}

export function compose(position: Vec3, rotation: Vec3, scale: Vec3): Mat4 {
  const m = rotationMatrix(rotation);
  for (let column = 0; column < 3; column += 1)
    for (let row = 0; row < 3; row += 1) m[column * 4 + row]! *= scale[column]!;
  m.set(position, 12);
  return m;
}

/** Shear from a parent with an uneven scale is lost, because an object has no value for it. */
export function decompose(m: Mat4): { position: Vec3; rotation: Vec3; scale: Vec3 } {
  const lengths = [0, 1, 2].map((column) => length(axisOf(m, column))) as unknown as [number, number, number];
  const mirrored = dot(cross(axisOf(m, 0), axisOf(m, 1)), axisOf(m, 2)) < 0;
  const scale: Vec3 = [mirrored ? -lengths[0] : lengths[0], lengths[1], lengths[2]];
  const rotation = identity();
  for (let column = 0; column < 3; column += 1)
    rotation.set(scaleBy(axisOf(m, column), 1 / (scale[column] || 1)), column * 4);
  return {
    position: tidyVector(translationOf(m)),
    rotation: tidyVector(rotationAngles(rotation)),
    scale: tidyVector(scale),
  };
}

export const axisOf = (m: Mat4, column: number): Vec3 => [
  m[column * 4]!,
  m[column * 4 + 1]!,
  m[column * 4 + 2]!,
];
export const translationOf = (m: Mat4): Vec3 => axisOf(m, 3);

export const transformPoint = (m: Mat4, [x, y, z]: Vec3): Vec3 => [
  m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
  m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
  m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
];
export const transformDirection = (m: Mat4, [x, y, z]: Vec3): Vec3 => [
  m[0]! * x + m[4]! * y + m[8]! * z,
  m[1]! * x + m[5]! * y + m[9]! * z,
  m[2]! * x + m[6]! * y + m[10]! * z,
];

export function invert(m: Mat4): Mat4 {
  const [a, b, c] = [axisOf(m, 0), axisOf(m, 1), axisOf(m, 2)];
  if (m[3] === 0 && m[7] === 0 && m[11] === 0 && m[15] === 1) {
    // Affine matrix: the rows of the inverse are cross products of the columns.
    const determinant = dot(a, cross(b, c)) || 1e-12;
    const rows = [cross(b, c), cross(c, a), cross(a, b)].map((row) => scaleBy(row, 1 / determinant));
    const position = translationOf(m);
    const result = identity();
    rows.forEach((row, index) => {
      result[index] = row[0];
      result[4 + index] = row[1];
      result[8 + index] = row[2];
      result[12 + index] = -dot(row, position);
    });
    return result;
  }
  return invertProjective(m);
}

function invertProjective(m: Mat4): Mat4 {
  // Gauss-Jordan elimination on [m | identity], with columns as the outer index.
  const left = Array.from(m);
  const right = Array.from(identity());
  for (let pivot = 0; pivot < 4; pivot += 1) {
    let best = pivot;
    for (let column = pivot + 1; column < 4; column += 1)
      if (Math.abs(left[column * 4 + pivot]!) > Math.abs(left[best * 4 + pivot]!)) best = column;
    for (const side of [left, right])
      for (let row = 0; row < 4; row += 1)
        [side[pivot * 4 + row], side[best * 4 + row]] = [side[best * 4 + row]!, side[pivot * 4 + row]!];
    const divisor = left[pivot * 4 + pivot]! || 1e-12;
    for (const side of [left, right]) for (let row = 0; row < 4; row += 1) side[pivot * 4 + row]! /= divisor;
    for (let column = 0; column < 4; column += 1) {
      if (column === pivot) continue;
      const factor = left[column * 4 + pivot]!;
      for (const side of [left, right])
        for (let row = 0; row < 4; row += 1) side[column * 4 + row]! -= factor * side[pivot * 4 + row]!;
    }
  }
  return new Float32Array(right);
}

export function perspective(fieldOfView: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fieldOfView / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

export function orthographic(halfWidth: number, halfHeight: number, near: number, far: number): Mat4 {
  const m = identity();
  m[0] = 1 / halfWidth;
  m[5] = 1 / halfHeight;
  m[10] = 2 / (near - far);
  m[14] = (far + near) / (near - far);
  return m;
}

export function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
  const z = normalize(subtract(eye, target));
  const x = normalize(cross(up, z));
  const y = cross(z, x);
  // prettier-ignore
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1,
  ]);
}

/** Linear RGB from 0 to 1. */
export function linearColor(hex: string): Vec3 {
  const value = Number.parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255].map((part) => (part / 255) ** 2.2) as unknown as Vec3;
}
