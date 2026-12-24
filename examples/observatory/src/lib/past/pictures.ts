import { Atmosphere, getMoonLight } from "../map/atmosphere";
import { drawLandscape } from "../map/landscape";
import { drawMoonDisc } from "../map/moonDisc";
import { Projection, toVector, type Camera } from "../map/projection";
import { createRandom } from "../map/random";
import { getSkyRotation, rotate, toEquatorialVector } from "../map/rotation";
import { getStarRadius, prepareStars } from "../map/stars";
import { faintStars, mainStars } from "../sky/catalog";
import { getMoon } from "../sky/moon";
import { getPlanet } from "../sky/planets";
import { getSun } from "../sky/sun";
import { getSiderealTime, MINUTE, toHorizontal } from "../sky/time";
import { createMoonImage } from "../map/moonSurface";

export const WIDTH = 1620;
export const HEIGHT = 1080;

type Context = OffscreenCanvasRenderingContext2D;

export interface Picture {
  id: string;
  title: string;
  /** Date, exposure, and instrument. */
  details: string;
  draw: (context: Context) => void;
}

const stars = prepareStars([...faintStars, ...mainStars]);

/** The sky of a real date and time over the hills. */
function drawView(
  context: Context,
  time: number,
  camera: Camera,
  {
    limit = 5.4,
    size = 1.6,
    drawSky,
  }: { limit?: number; size?: number; drawSky?: (projection: Projection) => void } = {},
) {
  const siderealTime = getSiderealTime(time);
  const rotation = getSkyRotation(siderealTime);
  const projection = new Projection(camera, WIDTH, HEIGHT);
  const sun = toHorizontal(getSun(time), siderealTime);
  const moon = getMoon(time);
  const moonPosition = toHorizontal(moon, siderealTime);
  new Atmosphere().draw(context, camera, { width: WIDTH, height: HEIGHT }, rotation, {
    sun: toVector(sun),
    sunAltitude: sun.altitude,
    moon: toVector(moonPosition),
    moonLight: getMoonLight(moonPosition.altitude, moon.illumination),
  });
  for (const { star, vector, fill } of stars) {
    if (star.magnitude > limit) continue;
    const direction = rotate(rotation, vector);
    const point = projection.project(direction);
    if (!point || direction[2] < 0 || !projection.isVisible(point)) continue;
    context.fillStyle = fill;
    context.beginPath();
    context.arc(point.x, point.y, getStarRadius(star.magnitude) * size, 0, 2 * Math.PI);
    context.fill();
  }
  drawSky?.(projection);
  drawLandscape(context, projection, camera.azimuth, { far: "#0e1422", near: "#030409", window: "#ffb45c" });
}

function drawTrails(context: Context) {
  const start = Date.UTC(2026, 1, 13, 21, 0);
  const camera: Camera = { azimuth: 2, altitude: 38, field: 76 };
  const projection = new Projection(camera, WIDTH, HEIGHT);
  drawView(context, start, camera, { limit: -9 });
  context.lineWidth = 1.7;
  // One line for each star, with a point every 6 minutes.
  const rotations = Array.from({ length: 31 }, (_, index) =>
    getSkyRotation(getSiderealTime(start + index * 6 * MINUTE)),
  );
  for (const { star, vector, fill } of stars) {
    context.strokeStyle = fill;
    context.globalAlpha = Math.min(1, 0.3 + (5.2 - star.magnitude) * 0.22);
    context.lineWidth = 1.1 + Math.max(0, 3.6 - star.magnitude) * 0.7;
    context.beginPath();
    let started = false;
    for (const rotation of rotations) {
      const direction = rotate(rotation, vector);
      const point = direction[2] > 0 ? projection.project(direction) : undefined;
      if (!point || !projection.isVisible(point, 300)) started = false;
      else if (started) context.lineTo(point.x, point.y);
      else {
        context.moveTo(point.x, point.y);
        started = true;
      }
    }
    context.stroke();
  }
  context.globalAlpha = 1;
  drawLandscape(context, projection, camera.azimuth, { far: "#0e1422", near: "#030409", window: "#ffb45c" });
}

const METEORS = 19;

function drawMeteors(context: Context) {
  const time = Date.UTC(2025, 11, 14, 0, 40);
  const camera: Camera = { azimuth: 205, altitude: 42, field: 74 };
  const rotation = getSkyRotation(getSiderealTime(time));
  const radiant = rotate(rotation, toEquatorialVector({ ra: 112, dec: 33 }));
  drawView(context, time, camera, {
    drawSky(projection) {
      const origin = projection.project(radiant)!;
      const random = createRandom(9);
      for (let count = 0; count < METEORS;) {
        const angle = random() * 2 * Math.PI;
        const from = 110 + random() * 640;
        const length = 50 + random() * 0.32 * from;
        const at = (distance: number) => ({
          x: origin.x + Math.cos(angle) * distance,
          y: origin.y + Math.sin(angle) * distance,
        });
        const [start, end] = [at(from), at(from + length)];
        if (!projection.isVisible(start) || !projection.isVisible(end) || end.y > HEIGHT * 0.85) continue;
        count++;
        const gradient = context.createLinearGradient(start.x, start.y, end.x, end.y);
        gradient.addColorStop(0, "rgb(160 255 210 / 0%)");
        gradient.addColorStop(0.7, "rgb(214 255 236 / 85%)");
        gradient.addColorStop(1, "rgb(255 255 255 / 20%)");
        context.strokeStyle = gradient;
        context.lineWidth = 1.6 + random() * 2.4;
        context.lineCap = "round";
        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        context.stroke();
      }
    },
  });
}

function drawFirstQuarter(context: Context) {
  const size = 940;
  context.fillStyle = "#04050a";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.drawImage(createMoonImage(size, [0.985, -0.12, 0.12]), (WIDTH - size) / 2, (HEIGHT - size) / 2);
}

function drawCrescent(context: Context) {
  const time = Date.UTC(2026, 5, 17, 21, 25);
  const siderealTime = getSiderealTime(time);
  const moon = getMoon(time);
  const position = toHorizontal(moon, siderealTime);
  const camera: Camera = { azimuth: position.azimuth + 4, altitude: position.altitude + 3, field: 30 };
  drawView(context, time, camera, {
    limit: 2.2,
    drawSky(projection) {
      const point = projection.project(toVector(position))!;
      const sun = projection.project(toVector({ ...toHorizontal(getSun(time), siderealTime) }))!;
      context.save();
      context.translate(point.x, point.y);
      // The dark side has some light from the Earth.
      drawMoonDisc(context, 26, moon.illumination, Math.atan2(sun.y - point.y, sun.x - point.x));
      context.restore();
      for (const id of ["venus", "jupiter"] as const) {
        const planet = projection.project(toVector(toHorizontal(getPlanet(id, time), siderealTime)))!;
        const glow = context.createRadialGradient(planet.x, planet.y, 0, planet.x, planet.y, 26);
        glow.addColorStop(0, "rgb(255 250 232)");
        glow.addColorStop(0.16, "rgb(255 250 232)");
        glow.addColorStop(0.24, "rgb(255 244 214 / 30%)");
        glow.addColorStop(1, "transparent");
        context.fillStyle = glow;
        context.fillRect(planet.x - 26, planet.y - 26, 52, 52);
      }
    },
  });
}

export const pictures: Picture[] = [
  {
    id: "trails",
    title: "Three hours around the Pole Star",
    details: "13 February 2026, 360 pictures of 30 s",
    draw: drawTrails,
  },
  {
    id: "milky-way",
    title: "Milky Way in the south",
    details: "14 August 2026, 13 s, 14 mm lens",
    draw: (context) =>
      drawView(context, Date.UTC(2026, 7, 14, 22, 50), { azimuth: 190, altitude: 33, field: 78 }),
  },
  {
    id: "meteors",
    title: `${METEORS} Geminids in one hour`,
    details: "14 December 2025, 240 pictures of 15 s",
    draw: drawMeteors,
  },
  {
    id: "moon",
    title: "Moon at the first quarter",
    details: "25 February 2026, 1/125 s, refractor",
    draw: drawFirstQuarter,
  },
  {
    id: "orion",
    title: "Orion above the dome",
    details: "10 January 2026, 8 s, 35 mm lens",
    draw: (context) =>
      drawView(
        context,
        Date.UTC(2026, 0, 10, 20, 35),
        { azimuth: 148, altitude: 22, field: 46 },
        { size: 2.1 },
      ),
  },
  {
    id: "crescent",
    title: "Moon, Venus, and Jupiter",
    details: "17 June 2026, 1/4 s, 85 mm lens",
    draw: drawCrescent,
  },
];

/** Draws a picture and returns its URL. */
export async function createPicture({ draw }: Picture) {
  // The browser can draw the page between two pictures.
  await new Promise((resolve) => setTimeout(resolve, 30));
  const canvas = new OffscreenCanvas(WIDTH, HEIGHT);
  draw(canvas.getContext("2d")!);
  return URL.createObjectURL(await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 }));
}
