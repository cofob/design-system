import { toVector, type Point, type Projection } from "./projection";
import { createRandom } from "./random";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const wave = (azimuth: number, turns: number, shift: number) =>
  Math.sin(((azimuth * turns + shift) * Math.PI) / 180);

/** Altitude of the hills in degrees. The number of waves is whole, so the hills close after one turn. */
const getFarHills = (azimuth: number) =>
  4.6 +
  1.5 * wave(azimuth, 3, 40) +
  1.1 * wave(azimuth, 7, 190) +
  0.45 * wave(azimuth, 17, 75) +
  0.18 * wave(azimuth, 41, 0);
export const getNearHills = (azimuth: number) =>
  1.9 + 1.4 * wave(azimuth, 2, 250) + 0.7 * wave(azimuth, 5, 20) + 0.16 * wave(azimuth, 23, 110);

const DOME = 146;
const random = createRandom(31);
const trees = Array.from({ length: 150 }, (_, index) => ({
  // The trees stand in small groups.
  azimuth: Math.floor(index / 10) * 24 + 7 + random() * 11,
  size: 0.5 + random() * 0.9,
})).filter(({ azimuth }) => Math.abs(azimuth - DOME) > 7);

export interface LandscapeColors {
  far: string;
  near: string;
  window: string;
}

/** Draws the hills around the observatory. The near hill has the color of the page, so the page starts there. */
export function drawLandscape(
  context: Context,
  projection: Projection,
  azimuth: number,
  colors: LandscapeColors,
) {
  const place = (direction: number, altitude: number) =>
    projection.project(toVector({ azimuth: direction, altitude }));

  const fill = (getAltitude: (azimuth: number) => number, color: string) => {
    context.beginPath();
    let last: Point | undefined;
    for (let step = -125; step <= 125; step += 0.5) {
      const point = place(azimuth + step, getAltitude(azimuth + step));
      if (!point) continue;
      if (last) context.lineTo(point.x, point.y);
      else {
        context.moveTo(point.x, projection.height * 4);
        context.lineTo(point.x, point.y);
      }
      last = point;
    }
    if (!last) return;
    context.lineTo(last.x, projection.height * 4);
    context.closePath();
    context.fillStyle = color;
    context.fill();
  };

  fill(getFarHills, colors.far);
  fill(getNearHills, colors.near);

  context.fillStyle = colors.near;
  context.beginPath();
  for (const { azimuth: direction, size } of trees) {
    const ground = getNearHills(direction) - 0.2;
    const [left, top, right] = [
      place(direction - size * 0.28, ground),
      place(direction, ground + size),
      place(direction + size * 0.28, ground),
    ];
    if (!left || !top || !right || !projection.isVisible(top, 20)) continue;
    context.moveTo(left.x, left.y);
    context.lineTo(top.x, top.y);
    context.lineTo(right.x, right.y);
  }
  context.fill();
  drawDome(context, place, colors);
}

function drawDome(
  context: Context,
  place: (azimuth: number, altitude: number) => Point | undefined,
  { near, window }: LandscapeColors,
) {
  const ground = getNearHills(DOME) - 0.6;
  const base = place(DOME, ground);
  const above = place(DOME, ground + 1);
  if (!base || !above) return;
  const degree = Math.hypot(above.x - base.x, above.y - base.y);
  context.save();
  context.translate(base.x, base.y);
  context.rotate(Math.atan2(above.x - base.x, base.y - above.y));
  context.scale(degree, -degree);
  context.fillStyle = near;
  context.fillRect(-1.35, 0, 2.7, 1.7);
  context.fillRect(1.2, 0, 2.6, 1.15);
  context.beginPath();
  context.arc(0, 1.7, 1.45, 0, Math.PI);
  context.fill();
  // The open slit of the dome and the door.
  context.fillStyle = window;
  context.beginPath();
  context.ellipse(0.35, 1.75, 0.2, 1.28, 0, 0, Math.PI);
  context.fill();
  context.fillRect(2.7, 0.62, 0.32, 0.56 - 0.2);
  context.restore();
}
