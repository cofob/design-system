import { RAD } from "../sky/angles";
import { getMilkyWay, galacticRotation } from "./milkyWay";
import { Projection, type Camera, type Vector } from "./projection";
import { multiply, transpose, type Matrix } from "./rotation";

type Color = [number, number, number];

/** Altitude of the Sun, then the color at the top of the sky and at the horizon. */
const palette: [number, Color, Color][] = [
  [-18, [5, 7, 16], [15, 21, 38]],
  [-12, [9, 14, 35], [28, 41, 74]],
  [-6, [20, 36, 80], [84, 104, 150]],
  [-1, [48, 82, 144], [150, 168, 196]],
  [5, [62, 116, 186], [186, 210, 232]],
  [20, [48, 112, 192], [168, 205, 238]],
];

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
const mixColor = (from: Color, to: Color, part: number) =>
  from.map((value, index) => mix(value, to[index], part)) as Color;

/** Linear between the points of a list, and constant before and after it. */
export function interpolate(points: [number, number][], value: number) {
  const next = points.findIndex(([position]) => position > value);
  if (next === 0) return points[0][1];
  if (next === -1) return points.at(-1)![1];
  const [[a, from], [b, to]] = [points[next - 1], points[next]];
  return mix(from, to, (value - a) / (b - a));
}

export function getSkyColors(sunAltitude: number): { top: Color; horizon: Color } {
  const next = palette.findIndex(([altitude]) => altitude > sunAltitude);
  if (next === 0) return { top: palette[0][1], horizon: palette[0][2] };
  if (next === -1) return { top: palette.at(-1)![1], horizon: palette.at(-1)![2] };
  const [[a, topA, horizonA], [b, topB, horizonB]] = [palette[next - 1], palette[next]];
  const part = (sunAltitude - a) / (b - a);
  return { top: mixColor(topA, topB, part), horizon: mixColor(horizonA, horizonB, part) };
}

export interface Light {
  sun: Vector;
  sunAltitude: number;
  moon: Vector;
  /** Brightness of the Moon from 0 to 1. It is 0 below the horizon. */
  moonLight: number;
}

/** The colors change slowly, so a small picture is enough. The browser makes it larger and smooth. */
const PIXELS = 26_000;

/** Draws the light of the Sun, the Moon, and the Milky Way. */
export class Atmosphere {
  private canvas = new OffscreenCanvas(1, 1);
  private context = this.canvas.getContext("2d", { willReadFrequently: true })!;

  draw(
    target: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    camera: Camera,
    size: { width: number; height: number },
    skyRotation: Matrix,
    light: Light,
  ) {
    const factor = Math.sqrt(PIXELS / (size.width * size.height));
    const width = Math.max(2, Math.round(size.width * factor));
    const height = Math.max(2, Math.round(size.height * factor));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    const image = this.context.createImageData(width, height);
    const projection = new Projection(camera, width, height);
    const { top, horizon } = getSkyColors(light.sunAltitude);
    const galactic = multiply(galacticRotation, transpose(skyRotation));
    const s = light.sunAltitude;
    const twilight = Math.exp(-(((s + 2.5) / 5.5) ** 2));
    const halo = interpolate(
      [
        [-3, 0],
        [3, 1],
      ],
      s,
    );
    const milkyWay =
      interpolate(
        [
          [-17, 1],
          [-11, 0],
        ],
        s,
      ) *
      (1 - 0.55 * light.moonLight);
    const sunLength = Math.hypot(light.sun[0], light.sun[1]);

    let offset = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const [e, n, z] = projection.unproject(x + 0.5, y + 0.5);
        const altitude = Math.max(0, Math.asin(z) / RAD);
        const part = 1 - Math.exp(-altitude / 24);
        let red = mix(horizon[0], top[0], part);
        let green = mix(horizon[1], top[1], part);
        let blue = mix(horizon[2], top[2], part);

        const toSun = e * light.sun[0] + n * light.sun[1] + z * light.sun[2];
        if (twilight > 0.01) {
          const flat = Math.hypot(e, n) * sunLength;
          const side = flat > 0.001 ? (e * light.sun[0] + n * light.sun[1]) / flat : 0;
          const glow = twilight * Math.exp(-altitude / 11) * Math.max(0, (side + 0.15) / 1.15) ** 2;
          red = mix(red, 255, glow * 0.85);
          green = mix(green, 150, glow * 0.7);
          blue = mix(blue, 84, glow * 0.6);
        }
        if (halo > 0) {
          const near = halo * Math.exp((toSun - 1) * 45);
          red = mix(red, 255, near);
          green = mix(green, 250, near);
          blue = mix(blue, 232, near);
        }
        if (light.moonLight > 0 && s < 0) {
          const toMoon = e * light.moon[0] + n * light.moon[1] + z * light.moon[2];
          const shine =
            light.moonLight * (0.05 + 0.1 * Math.exp((toMoon - 1) * 9) + 0.22 * Math.exp((toMoon - 1) * 160));
          red += 150 * shine;
          green += 176 * shine;
          blue += 220 * shine;
        }
        if (milkyWay > 0 && altitude > 1) {
          const band = getMilkyWay(
            galactic[0][0] * e + galactic[0][1] * n + galactic[0][2] * z,
            galactic[1][0] * e + galactic[1][1] * n + galactic[1][2] * z,
            galactic[2][0] * e + galactic[2][1] * n + galactic[2][2] * z,
          );
          // The air near the horizon takes the light away.
          const bright = band * milkyWay * Math.min(1, altitude / 18);
          red += 118 * bright;
          green += 126 * bright;
          blue += 156 * bright;
        }
        image.data[offset++] = red;
        image.data[offset++] = green;
        image.data[offset++] = blue;
        image.data[offset++] = 255;
      }
    this.context.putImageData(image, 0, 0);
    target.imageSmoothingEnabled = true;
    target.imageSmoothingQuality = "high";
    target.drawImage(this.canvas, 0, 0, size.width, size.height);
  }
}

export const getMoonLight = (altitude: number, illumination: number) =>
  altitude > 0 ? illumination ** 1.5 * Math.min(1, altitude / 10) : 0;
