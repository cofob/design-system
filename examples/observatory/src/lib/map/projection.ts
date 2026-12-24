import { RAD, turn, type Horizontal } from "../sky/angles";

/** East, north, and up. */
export type Vector = [number, number, number];

export interface Camera extends Horizontal {
  /** Height of the picture in degrees. */
  field: number;
}

export interface Point {
  x: number;
  y: number;
}

export function toVector({ azimuth, altitude }: Horizontal): Vector {
  const [a, h] = [azimuth * RAD, altitude * RAD];
  return [Math.sin(a) * Math.cos(h), Math.cos(a) * Math.cos(h), Math.sin(h)];
}

export const toHorizontalAngles = ([east, north, up]: Vector): Horizontal => ({
  azimuth: turn(Math.atan2(east, north) / RAD),
  altitude: Math.asin(Math.max(-1, Math.min(1, up))) / RAD,
});

/** The center of the projection is nearer to the horizon than the center of the picture, so the horizon is flatter. */
const CENTER = 0.35;

/** Stereographic projection. It keeps the form of small areas, so the constellations look right at the edge, too. */
export class Projection {
  readonly scale: number;
  private middle: number;
  private forward: Vector;
  private right: Vector;
  private up: Vector;

  constructor(
    camera: Camera,
    readonly width: number,
    readonly height: number,
  ) {
    const [a, h] = [camera.azimuth * RAD, camera.altitude * CENTER * RAD];
    this.forward = toVector({ azimuth: camera.azimuth, altitude: camera.altitude * CENTER });
    this.right = [Math.cos(a), -Math.sin(a), 0];
    this.up = [-Math.sin(a) * Math.sin(h), -Math.cos(a) * Math.sin(h), Math.cos(h)];
    this.scale = height / (4 * Math.tan((camera.field * RAD) / 4));
    this.middle = height / 2 + 2 * Math.tan((camera.altitude * RAD - h) / 2) * this.scale;
  }

  /** Undefined for the part of the sky behind the observer. */
  project([e, n, z]: Vector): Point | undefined {
    const [f, r, u] = [this.forward, this.right, this.up];
    const depth = e * f[0] + n * f[1] + z * f[2];
    if (depth < -0.6) return;
    const factor = (2 / (1 + depth)) * this.scale;
    return {
      x: this.width / 2 + (e * r[0] + n * r[1] + z * r[2]) * factor,
      y: this.middle - (e * u[0] + n * u[1] + z * u[2]) * factor,
    };
  }

  unproject(x: number, y: number): Vector {
    const [f, r, u] = [this.forward, this.right, this.up];
    const px = (x - this.width / 2) / this.scale;
    const py = (this.middle - y) / this.scale;
    const square = px * px + py * py;
    const depth = (4 - square) / (4 + square);
    const side = 4 / (4 + square);
    return [
      f[0] * depth + (r[0] * px + u[0] * py) * side,
      f[1] * depth + (r[1] * px + u[1] * py) * side,
      f[2] * depth + (r[2] * px + u[2] * py) * side,
    ];
  }

  isVisible({ x, y }: Point, margin = 0) {
    return x > -margin && y > -margin && x < this.width + margin && y < this.height + margin;
  }
}
