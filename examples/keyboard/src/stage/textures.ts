import { MAX_ENGRAVING, type LegendsId } from "../config/options";
import { offsetHull, type Half, type Key, type Point } from "../layout/layout";
import { getLegend, type LettersId } from "../layout/legends";

/** The area that the plate and the circuit board textures cover, in millimeters around the center of a half. */
export const TEXTURE_SPAN = 190;
export const ATLAS_CELLS = 8;

/** Pixels. */
const SHADOW_OFFSET = 4000;

const SANS = '"Manrope", ui-sans-serif, system-ui, sans-serif';

function createContext(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas.getContext("2d")!;
}

/** Draws in millimeters around the center of the half. */
function useMillimeters(context: CanvasRenderingContext2D, half: Half) {
  const scale = context.canvas.width / TEXTURE_SPAN;
  context.setTransform(scale, 0, 0, scale, context.canvas.width / 2, context.canvas.height / 2);
  context.translate(-half.center.x, -half.center.z);
}

function atKey(context: CanvasRenderingContext2D, key: Key, draw: () => void) {
  context.save();
  context.translate(key.x, key.z);
  context.rotate(key.angle);
  draw();
  context.restore();
}

function trace(context: CanvasRenderingContext2D, points: Point[]) {
  context.beginPath();
  for (const { x, z } of points) context.lineTo(x, z);
  context.closePath();
}

/** Red: engraving. Green: shadow of the keycaps. Alpha: 0 where the plate has a hole. */
export function drawPlate(half: Half, engraving: string, knob: boolean) {
  const context = createContext(2048);
  context.fillStyle = "#000";
  context.fillRect(0, 0, 2048, 2048);
  useMillimeters(context, half);

  // The filter property does not work in all browsers, so the keys are outside of the canvas and only their blurred
  // shadows are in the picture.
  context.shadowColor = "#0f0";
  context.shadowBlur = 44;
  context.shadowOffsetX = SHADOW_OFFSET;
  context.translate((-SHADOW_OFFSET * TEXTURE_SPAN) / 2048, 0);
  for (const key of half.keys) atKey(context, key, () => context.fillRect(-9.2, -9.2, 18.4, 18.4));
  context.shadowColor = "transparent";
  useMillimeters(context, half);

  const text = engraving.slice(0, MAX_ENGRAVING);
  if (text) {
    context.globalCompositeOperation = "lighter";
    context.fillStyle = "#f00";
    context.font = `600 5.4px ${SANS}`;
    context.textBaseline = "middle";
    context.fillText(text, half.engraving.x, half.engraving.z);
    context.globalCompositeOperation = "source-over";
  }

  context.globalCompositeOperation = "destination-out";
  for (const key of half.keys)
    atKey(context, key, () => {
      context.beginPath();
      context.roundRect(-7, -7, 14, 14, 0.5);
      context.fill();
    });
  if (knob) {
    context.beginPath();
    context.arc(half.knob.x, half.knob.z, 3.6, 0, 2 * Math.PI);
    context.fill();
  }
  return context.canvas;
}

/** Color of the circuit board. */
export function drawCircuitBoard(half: Half, layout: string) {
  const context = createContext(1024);
  context.fillStyle = "#15382f";
  context.fillRect(0, 0, 1024, 1024);
  useMillimeters(context, half);
  context.lineWidth = 0.45;
  context.lineJoin = "round";
  context.strokeStyle = "#2b6350";
  const mirror = half.side === "left" ? 1 : -1;
  const controller = { x: half.knob.x - mirror * 3, z: half.knob.z + 24 };
  half.keys.forEach((key, index) => {
    // One trace for each key to the controller, first across and then at 45 degrees.
    const end = { x: controller.x - mirror * 8, z: controller.z - 14 + (index % 14) * 2 };
    const start = { x: key.x + mirror * 6, z: key.z + 5 + (index % 4) * 0.9 };
    const diagonal = Math.min(Math.abs(end.x - start.x), Math.abs(end.z - start.z));
    context.beginPath();
    context.moveTo(start.x, start.z);
    context.lineTo(end.x - mirror * diagonal, start.z);
    context.lineTo(end.x, start.z + Math.sign(end.z - start.z) * diagonal);
    context.lineTo(end.x, end.z);
    context.stroke();
  });
  context.strokeStyle = "#e8e6da";
  context.lineWidth = 0.22;
  for (const key of half.keys)
    atKey(context, key, () => {
      context.strokeRect(-7.8, -7.8, 15.6, 15.6);
      context.fillStyle = "#1a1b1d";
      context.fillRect(-6, 2.6, 11, 4.2);
      context.fillStyle = "#c9a54e";
      for (const [x, z, radius] of [
        [0, 0, 2],
        [-5.1, 0, 0.9],
        [5.1, 0, 0.9],
        [2.5, -5, 1.3],
        [-3.8, -2.6, 1.3],
      ]) {
        context.beginPath();
        context.arc(x, z, radius, 0, 2 * Math.PI);
        context.fill();
      }
    });
  context.fillStyle = "#1a1b1d";
  context.fillRect(controller.x - 7, controller.z - 15, 14, 30);
  context.fillStyle = "#b9bcc0";
  context.fillRect(controller.x - 5, controller.z - 12, 10, 10);
  context.fillStyle = "#e8e6da";
  context.font = `600 4px ${SANS}`;
  context.fillText(
    `Skerry ${layout} ${half.side}`,
    half.engraving.x - (mirror < 0 ? 46 : 0),
    half.engraving.z,
  );
  return context.canvas;
}

export type LegendAtlas = { canvas: HTMLCanvasElement; cells: Map<string, number> };

/** One cell for each key. Only alpha is used. */
export function drawLegends(keys: Key[], position: LegendsId, letters: LettersId): LegendAtlas {
  const size = 2048;
  const cell = size / ATLAS_CELLS;
  const context = createContext(size);
  const cells = new Map<string, number>();
  context.fillStyle = "#fff";
  context.textBaseline = "middle";
  keys.forEach((key, index) => {
    cells.set(key.code, index);
    if (position === "none") return;
    const { main, shift } = getLegend(key.code, letters);
    const long = main.length > 1;
    context.save();
    context.translate((index % ATLAS_CELLS) * cell, Math.floor(index / ATLAS_CELLS) * cell);
    if (position === "corner") {
      context.textAlign = "left";
      context.font = `600 ${long ? 40 : 66}px ${SANS}`;
      const left = cell * 0.24;
      if (shift && !long) {
        context.font = `600 50px ${SANS}`;
        context.fillText(shift, left, cell * 0.33);
        context.fillText(main, left, cell * 0.62);
      } else context.fillText(main, left, cell * 0.33);
    } else {
      context.textAlign = "center";
      const large = position === "front" ? 74 : 92;
      context.font = `600 ${long ? 44 : large}px ${SANS}`;
      context.fillText(main, cell / 2, cell / 2);
    }
    context.restore();
  });
  return { canvas: context.canvas, cells };
}

/** Soft shadow below a half where it stands on the table. */
export function drawContactShadow(half: Half) {
  const context = createContext(256);
  useMillimeters(context, half);
  context.shadowColor = "#000";
  context.shadowBlur = 16;
  context.shadowOffsetX = SHADOW_OFFSET;
  context.translate((-SHADOW_OFFSET * TEXTURE_SPAN) / 256, 0);
  trace(context, offsetHull(half.hull, 7));
  context.fill();
  return context.canvas;
}
