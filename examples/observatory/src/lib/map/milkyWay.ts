import { RAD } from "../sky/angles";
import { createRandom } from "./random";
import type { Matrix } from "./rotation";

/** Turns an equatorial vector into a galactic one. */
export const galacticRotation: Matrix = [
  [-0.0548755604, -0.8734370902, -0.4838350155],
  [0.4941094279, -0.44482963, 0.7469822445],
  [-0.867666149, -0.1980763734, 0.4559837762],
];

const COLUMNS = 720;
const ROWS = 140;
/** Largest galactic latitude in degrees. */
const HEIGHT = 35;

let map: Float32Array | undefined;

/** Smooth noise that repeats after one turn. */
function createNoise(columns: number, rows: number, random: () => number) {
  const values = Float32Array.from({ length: columns * (rows + 2) }, random);
  const smooth = (value: number) => value * value * (3 - 2 * value);
  return (u: number, v: number) => {
    const [x, y] = [u * columns, v * rows];
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const [tx, ty] = [smooth(x - x0), smooth(y - y0)];
    const at = (column: number, row: number) => values[(column % columns) + row * columns];
    const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
    const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
    return top * (1 - ty) + bottom * ty;
  };
}

/** The Milky Way is not a photo but a band with noise. The bright and dark areas are at their real longitudes. */
function createMap() {
  const random = createRandom(7);
  const noises = [18, 40, 90, 200].map((columns) => createNoise(columns, Math.round(columns / 5), random));
  const result = new Float32Array(COLUMNS * ROWS);
  const bump = (distance: number, width: number) => Math.exp(-((distance / width) ** 2));
  for (let row = 0; row < ROWS; row++)
    for (let column = 0; column < COLUMNS; column++) {
      const longitude = (column / COLUMNS) * 360;
      const latitude = (row / ROWS) * 2 * HEIGHT - HEIGHT;
      const noise = noises.reduce(
        (sum, get, index) => sum + get(column / COLUMNS, row / ROWS) / 2 ** (index + 1),
        0,
      );
      const fromCenter = Math.min(longitude, 360 - longitude);
      const strength =
        0.34 +
        0.75 * bump(fromCenter, 38) +
        0.42 * bump(longitude - 78, 22) +
        0.12 * bump(longitude - 130, 30);
      const width = 6 + 6 * bump(fromCenter, 30) + 2 * bump(longitude - 78, 20);
      const wave = (noises[0](column / COLUMNS, 0.3) - 0.5) * 6;
      let light = strength * bump(latitude - wave, width) * (0.35 + 1.3 * noise);
      // The dark dust between Cygnus and the center.
      if (longitude < 95 || longitude > 330) {
        const middle = 1.5 + 3 * Math.sin(longitude * RAD * 2) + wave * 0.6;
        light *=
          1 - 0.75 * bump(latitude - middle, 2.6 + 2.4 * noise) * Math.min(1, (95 - (longitude % 330)) / 25);
      }
      result[row * COLUMNS + column] = Math.max(0, light - 0.05);
    }
  return result;
}

/** Brightness of the Milky Way in the direction of a galactic vector, from 0 to about 1. */
export function getMilkyWay(x: number, y: number, z: number) {
  map ??= createMap();
  const latitude = Math.asin(z) / RAD;
  if (Math.abs(latitude) >= HEIGHT - 1) return 0;
  const longitude = Math.atan2(y, x) / RAD;
  const column = (((longitude + 360) % 360) / 360) * COLUMNS;
  const row = ((latitude + HEIGHT) / (2 * HEIGHT)) * ROWS;
  const [c, r] = [Math.floor(column), Math.floor(row)];
  const [tx, ty] = [column - c, row - r];
  const at = (dc: number, dr: number) => map![((c + dc) % COLUMNS) + (r + dr) * COLUMNS];
  return (at(0, 0) * (1 - tx) + at(1, 0) * tx) * (1 - ty) + (at(0, 1) * (1 - tx) + at(1, 1) * tx) * ty;
}
