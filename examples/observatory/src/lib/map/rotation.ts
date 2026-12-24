import { RAD, type Equatorial } from "../sky/angles";
import { place } from "../sky/place";
import type { Vector } from "./projection";

export type Matrix = [Vector, Vector, Vector];

export function toEquatorialVector({ ra, dec }: Equatorial): Vector {
  const [a, d] = [ra * RAD, dec * RAD];
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}

/** Turns an equatorial vector into east, north, and up. */
export function getSkyRotation(siderealTime: number): Matrix {
  const [t, l] = [siderealTime * RAD, place.latitude * RAD];
  return [
    [-Math.sin(t), Math.cos(t), 0],
    [-Math.sin(l) * Math.cos(t), -Math.sin(l) * Math.sin(t), Math.cos(l)],
    [Math.cos(l) * Math.cos(t), Math.cos(l) * Math.sin(t), Math.sin(l)],
  ];
}

export const rotate = (matrix: Matrix, [x, y, z]: Vector): Vector => [
  matrix[0][0] * x + matrix[0][1] * y + matrix[0][2] * z,
  matrix[1][0] * x + matrix[1][1] * y + matrix[1][2] * z,
  matrix[2][0] * x + matrix[2][1] * y + matrix[2][2] * z,
];

/** `rotate` with the result turns by `second` and then by `first`. */
export const multiply = (first: Matrix, second: Matrix) =>
  first.map((row) =>
    [0, 1, 2].map((column) => row.reduce((sum, value, index) => sum + value * second[index][column], 0)),
  ) as Matrix;

/** The inverse of a rotation. */
export const transpose = (matrix: Matrix) =>
  [0, 1, 2].map((row) => [0, 1, 2].map((column) => matrix[column][row])) as Matrix;
