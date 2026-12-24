import type { Horizontal } from "../sky/angles";
import { compass, RAD } from "../sky/angles";
import { constellations, deepSkyObjects, faintStars, mainStars } from "../sky/catalog";
import { getMoon } from "../sky/moon";
import { skyObjects, type SkyObject } from "../sky/objects";
import { getSun } from "../sky/sun";
import { getSiderealTime, toHorizontal } from "../sky/time";
import { Atmosphere, getMoonLight, interpolate, type Light } from "./atmosphere";
import { drawLandscape, getNearHills, type LandscapeColors } from "./landscape";
import { drawMoonDisc } from "./moonDisc";
import { Projection, toVector, type Camera, type Point } from "./projection";
import { getSkyRotation, rotate, toEquatorialVector, type Matrix } from "./rotation";
import { getStarRadius, prepareStars } from "./stars";

export type MapLayer = "lines" | "names" | "grid";

export interface MapOptions {
  layers: readonly string[];
  /** Red light keeps the eyes used to the dark. */
  red: boolean;
  selected?: SkyObject;
}

const main = prepareStars(mainStars);
const faint = prepareStars(faintStars);
const vectors = new Map(main.map(({ star, vector }) => [star, vector]));
const figures = constellations.map(({ name, lines }) => {
  const stars = [...new Set(lines.flat())];
  const sum = stars.reduce(
    (total, star) => total.map((value, axis) => value + vectors.get(star)![axis]),
    [0, 0, 0],
  );
  const length = Math.hypot(...sum);
  return {
    name,
    lines: lines.map((line) => line.map((star) => vectors.get(star)!)),
    center: sum.map((value) => value / length) as [number, number, number],
  };
});
const deepSky = deepSkyObjects.map((object) => ({ ...object, vector: toEquatorialVector(object) }));
const planetColors: Record<string, string> = {
  mercury: "#d8cfc4",
  venus: "#fff6dc",
  mars: "#ff9a6b",
  jupiter: "#ffe9c9",
  saturn: "#f5dfa8",
};
const planets = skyObjects.filter(({ id }) => id in planetColors);

/** Largest distance between the pointer and an object, in pixels. */
const HIT_DISTANCE = 22;

export class SkyRenderer {
  private context: CanvasRenderingContext2D;
  private atmosphere = new Atmosphere();
  private targets: (Point & { object: SkyObject; size: number })[] = [];
  private labels: { x: number; y: number; width: number; height: number }[] = [];
  private projection?: Projection;

  constructor(private canvas: HTMLCanvasElement) {
    this.context = canvas.getContext("2d")!;
  }

  draw(time: number, camera: Camera, options: MapOptions) {
    const { canvas, context } = this;
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    if (!width || !height) return;
    // Sharp on all screens, but not more pixels than a 4K screen has.
    const ratio = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(9_000_000 / (width * height))));
    const [pixelWidth, pixelHeight] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const siderealTime = getSiderealTime(time);
    const rotation = getSkyRotation(siderealTime);
    const projection = new Projection(camera, width, height);
    this.projection = projection;
    this.targets = [];
    this.labels = [];
    const sun = toHorizontal(getSun(time), siderealTime);
    const moon = getMoon(time);
    const moonPosition = toHorizontal(moon, siderealTime);
    const light: Light = {
      sun: toVector(sun),
      sunAltitude: sun.altitude,
      moon: toVector(moonPosition),
      moonLight: getMoonLight(moonPosition.altitude, moon.illumination),
    };
    this.atmosphere.draw(context, camera, { width, height }, rotation, light);

    // The faintest star that the eye sees in this light. A closer view shows more, as a telescope does.
    const zoom = Math.log2(68 / camera.field) * 0.5;
    const limit =
      interpolate(
        [
          [-17, 5.3],
          [-12, 4.4],
          [-6, 2],
          [-2, 0],
          [2, -3.6],
        ],
        sun.altitude,
      ) -
      light.moonLight * 0.5 +
      zoom;
    const size = Math.min(1.7, Math.max(0.85, height / 700)) * (1 + zoom * 0.35);
    const night = interpolate(
      [
        [-14, 1],
        [-5, 0],
      ],
      sun.altitude,
    );

    if (options.layers.includes("grid")) this.drawGrid(projection, Math.max(0.35, night));
    if (options.layers.includes("lines") && night > 0) this.drawLines(projection, rotation, night);
    this.drawStars(projection, rotation, limit, size);
    if (sun.altitude > -2) this.drawSun(projection, light);
    // Before the other names, so that this name always has its place.
    if (options.selected) this.drawSelection(options.selected, projection, time, siderealTime);
    this.drawPlanets(projection, time, siderealTime, limit, size, options);
    this.drawMoon(projection, moon.illumination, light, size, options);
    if (night > 0.4) this.drawDeepSky(projection, rotation, options, night);
    if (options.layers.includes("names") && night > 0) this.drawNames(projection, rotation, camera, night);

    if (options.red) {
      context.globalCompositeOperation = "multiply";
      context.fillStyle = "#ff4630";
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = "source-over";
    }
    const colors = this.getColors(night, options.red);
    drawLandscape(context, projection, camera.azimuth, colors);
    this.drawCompass(projection, colors.label);
  }

  /** The object at a point of the canvas. */
  find(x: number, y: number) {
    const [nearest] = this.targets
      .map((target) => ({ ...target, distance: Math.hypot(target.x - x, target.y - y) - target.size }))
      .filter(({ distance }) => distance < HIT_DISTANCE)
      .sort((a, b) => a.distance - b.distance);
    return nearest?.object;
  }

  /** Changes the camera, so that the sky follows the pointer. */
  drag(camera: Camera, dx: number, dy: number): Camera {
    const degree = this.projection!.scale * RAD;
    return {
      ...camera,
      azimuth: camera.azimuth - dx / degree / Math.cos(camera.altitude * RAD),
      altitude: camera.altitude + dy / degree,
    };
  }

  private getColors(night: number, red: boolean): LandscapeColors & { label: string } {
    const styles = getComputedStyle(this.canvas);
    const near = styles.getPropertyValue("--cf-color-canvas");
    return {
      near,
      far: red ? "#1c0806" : `color-mix(in oklab, #101728 ${Math.round(night * 78 + 14)}%, #8496ae)`,
      window: red ? "#ff5a40" : "#ffb45c",
      label: styles.getPropertyValue("--cf-color-text-muted"),
    };
  }

  private drawStars(projection: Projection, rotation: Matrix, limit: number, size: number) {
    const { context } = this;
    for (const { star, vector, fill } of limit > 3 ? [...faint, ...main] : main) {
      if (star.magnitude > limit + 0.6) continue;
      const direction = rotate(rotation, vector);
      if (direction[2] < 0) continue;
      const point = projection.project(direction);
      if (!point || !projection.isVisible(point, 10)) continue;
      // The air makes low stars weaker.
      const air = Math.min(1, 0.25 + direction[2] * 3);
      const radius = getStarRadius(star.magnitude) * size;
      context.globalAlpha = Math.min(1, (limit + 0.6 - star.magnitude) / 1.4) * air;
      context.fillStyle = fill;
      context.beginPath();
      context.arc(point.x, point.y, radius, 0, 2 * Math.PI);
      context.fill();
      if (star.magnitude < 1.6) this.drawGlow(point, radius * 5, fill, 0.32 * context.globalAlpha);
    }
    context.globalAlpha = 1;
  }

  private drawGlow({ x, y }: Point, radius: number, color: string, alpha: number) {
    const { context } = this;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.35, `color-mix(in srgb, ${color} 25%, transparent)`);
    gradient.addColorStop(1, "transparent");
    const before = context.globalAlpha;
    context.globalAlpha = alpha;
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    context.globalAlpha = before;
  }

  private drawLines(projection: Projection, rotation: Matrix, night: number) {
    const { context } = this;
    context.strokeStyle = `rgb(150 178 226 / ${0.42 * night})`;
    context.lineWidth = 1;
    context.beginPath();
    for (const { lines } of figures)
      for (const line of lines) {
        const points = line.map((vector) => projection.project(rotate(rotation, vector)));
        for (let index = 1; index < points.length; index++) {
          const [from, to] = [points[index - 1], points[index]];
          if (!from || !to || !(projection.isVisible(from) || projection.isVisible(to))) continue;
          // The line does not touch the stars.
          const length = Math.hypot(to.x - from.x, to.y - from.y);
          const gap = Math.min(7, length / 4) / length;
          context.moveTo(from.x + (to.x - from.x) * gap, from.y + (to.y - from.y) * gap);
          context.lineTo(to.x - (to.x - from.x) * gap, to.y - (to.y - from.y) * gap);
        }
      }
    context.stroke();
  }

  private drawGrid(projection: Projection, strength: number) {
    const { context } = this;
    const drawCurve = (positions: Horizontal[]) => {
      let started = false;
      for (const position of positions) {
        const point = projection.project(toVector(position));
        if (!point || !projection.isVisible(point, 400)) {
          started = false;
          continue;
        }
        if (started) context.lineTo(point.x, point.y);
        else context.moveTo(point.x, point.y);
        started = true;
      }
    };
    const steps = (count: number, size: number) =>
      Array.from({ length: count + 1 }, (_, index) => index * size);
    context.strokeStyle = `rgb(150 178 226 / ${0.24 * strength})`;
    context.lineWidth = 1;
    context.beginPath();
    for (const altitude of [15, 30, 45, 60, 75])
      drawCurve(steps(120, 3).map((azimuth) => ({ azimuth, altitude })));
    for (const azimuth of steps(23, 15)) drawCurve(steps(25, 3).map((altitude) => ({ azimuth, altitude })));
    context.stroke();
  }

  private drawSun(projection: Projection, light: Light) {
    const point = projection.project(light.sun);
    if (!point) return;
    const radius = Math.max(11, projection.scale * RAD * 0.5);
    this.drawGlow(point, radius * 5, "#fff4d0", 0.9);
    this.context.fillStyle = "#fffaf0";
    this.context.beginPath();
    this.context.arc(point.x, point.y, radius, 0, 2 * Math.PI);
    this.context.fill();
  }

  private drawPlanets(
    projection: Projection,
    time: number,
    siderealTime: number,
    limit: number,
    size: number,
    { layers }: MapOptions,
  ) {
    for (const object of planets) {
      const magnitude = object.getMagnitude(time);
      const position = toHorizontal(object.getPosition(time), siderealTime);
      const point = projection.project(toVector(position));
      if (!point || position.altitude < 0 || magnitude > limit || !projection.isVisible(point)) continue;
      const radius = Math.max(2.2, getStarRadius(magnitude) * size * 0.9);
      const color = planetColors[object.id];
      this.drawGlow(point, radius * 5, color, 0.4);
      this.context.fillStyle = color;
      this.context.beginPath();
      this.context.arc(point.x, point.y, radius, 0, 2 * Math.PI);
      this.context.fill();
      this.targets.push({ ...point, object, size: radius });
      if (layers.includes("names")) this.drawLabel(object.name, point, radius, "rgb(255 236 205 / 95%)", 600);
    }
  }

  private drawMoon(
    projection: Projection,
    illumination: number,
    light: Light,
    size: number,
    { layers }: MapOptions,
  ) {
    const point = projection.project(light.moon);
    if (!point || light.moon[2] < 0 || !projection.isVisible(point, 60)) return;
    // Three times larger than in the sky, so that the phase is visible.
    const radius = Math.max(11 * size, projection.scale * RAD * 0.26 * 1.2);
    const toSun = light.moon.map((value, axis) => value + light.sun[axis] * 0.02) as [number, number, number];
    const length = Math.hypot(...toSun);
    const next = projection.project(toSun.map((value) => value / length) as [number, number, number])!;
    const { context } = this;
    context.save();
    context.translate(point.x, point.y);
    if (light.sunAltitude > -4) context.globalAlpha = 0.75;
    drawMoonDisc(context, radius, illumination, Math.atan2(next.y - point.y, next.x - point.x));
    context.restore();
    const object = skyObjects.find(({ id }) => id === "moon")!;
    this.targets.push({ ...point, object, size: radius });
    if (layers.includes("names")) this.drawLabel("Moon", point, radius, "rgb(255 250 236 / 95%)", 600);
  }

  private drawDeepSky(
    projection: Projection,
    rotation: Matrix,
    { layers, selected }: MapOptions,
    night: number,
  ) {
    const { context } = this;
    for (const { id, vector } of deepSky) {
      const direction = rotate(rotation, vector);
      const point = projection.project(direction);
      if (!point || direction[2] < 0.05 || !projection.isVisible(point)) continue;
      const object = skyObjects.find((item) => item.id === id)!;
      this.targets.push({ ...point, object, size: 5 });
      context.strokeStyle = `rgb(160 222 214 / ${0.75 * night})`;
      context.lineWidth = 1.25;
      context.setLineDash([2.5, 2]);
      context.beginPath();
      context.arc(point.x, point.y, 5, 0, 2 * Math.PI);
      context.stroke();
      context.setLineDash([]);
      const short = object.name.split(", ").at(-1)!;
      if (layers.includes("names") && selected !== object)
        this.drawLabel(short, point, 6, `rgb(168 222 214 / ${0.8 * night})`);
    }
  }

  private drawNames(projection: Projection, rotation: Matrix, camera: Camera, night: number) {
    const limit = camera.field < 40 ? 4 : camera.field < 60 ? 2.4 : 1.7;
    for (const { star, vector } of main) {
      if (!star.name) continue;
      const direction = rotate(rotation, vector);
      const point = projection.project(direction);
      if (!point || direction[2] < 0.04 || !projection.isVisible(point)) continue;
      const object = skyObjects.find(({ name }) => name === star.name)!;
      this.targets.push({ ...point, object, size: getStarRadius(star.magnitude) });
      if (star.magnitude < limit)
        this.drawLabel(
          star.name,
          point,
          getStarRadius(star.magnitude) + 1,
          `rgb(226 233 250 / ${0.88 * night})`,
        );
    }
    for (const { name, center } of figures) {
      const direction = rotate(rotation, center);
      const point = projection.project(direction);
      if (point && direction[2] > 0.12 && projection.isVisible(point, -20))
        this.drawLabel(name, point, 0, `rgb(150 178 226 / ${0.8 * night})`, 500, "center");
    }
  }

  /** Draws the text only if no other text is at its place. */
  private drawLabel(
    text: string,
    { x, y }: Point,
    distance: number,
    color: string,
    weight = 500,
    align: "left" | "center" = "left",
  ) {
    const { context } = this;
    context.font = `${weight} 12px Manrope, sans-serif`;
    const width = context.measureText(text).width;
    const box = { x: align === "center" ? x - width / 2 : x + distance + 5, y: y - 8, width, height: 16 };
    const covered = this.labels.some(
      (label) =>
        box.x < label.x + label.width + 6 &&
        label.x < box.x + box.width + 6 &&
        box.y < label.y + label.height &&
        label.y < box.y + box.height,
    );
    if (covered) return;
    this.labels.push(box);
    context.fillStyle = color;
    context.textBaseline = "middle";
    context.textAlign = "left";
    context.fillText(text, box.x, y);
  }

  private drawSelection(object: SkyObject, projection: Projection, time: number, siderealTime: number) {
    const position = toHorizontal(object.getPosition(time), siderealTime);
    const point = projection.project(toVector(position));
    if (!point) return;
    const radius = object.id === "moon" ? 26 : 16;
    const { context } = this;
    context.strokeStyle = "#ffffff";
    context.lineWidth = 1.5;
    context.beginPath();
    for (let quarter = 0; quarter < 4; quarter++) {
      const start = quarter * (Math.PI / 2) + Math.PI / 4 - 0.45;
      context.moveTo(point.x + radius * Math.cos(start), point.y + radius * Math.sin(start));
      context.arc(point.x, point.y, radius, start, start + 0.9);
    }
    context.stroke();
    this.drawLabel(object.name, point, radius, "#ffffff", 600);
  }

  private drawCompass(projection: Projection, color: string) {
    const { context } = this;
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "top";
    for (const { label, azimuth } of compass) {
      const point = projection.project(toVector({ azimuth, altitude: getNearHills(azimuth) }));
      if (!point || !projection.isVisible(point, -8)) continue;
      context.font = `${label.length === 1 ? 700 : 500} 13px Manrope, sans-serif`;
      context.fillText(label, point.x, point.y + 12);
    }
  }
}
