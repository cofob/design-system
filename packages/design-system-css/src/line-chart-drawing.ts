import { formatNumber, toTimestamp } from "./format.js";
import type { DateInput } from "./format.js";
import { createZoneOffset, DAY, getTimeTicks } from "./internal/time-ticks.js";
import type { TimeTick } from "./internal/time-ticks.js";
import type { Tone } from "./types.js";

export interface LineChartPoint {
  /** Position: a number, or a date on a time axis. */
  x: DateInput;
  /** Value. Null makes a gap. */
  y: number | null;
}

export interface LineChartSeries {
  label: string;
  /** Points from the smallest position to the largest. */
  points: readonly LineChartPoint[];
  /** Replaces the color that the order of the series gives. */
  tone?: Tone | undefined;
  /** Fills the space between the line and zero. */
  area?: boolean | undefined;
  /** Draws a quiet line for comparison, without a value at the cursor. */
  muted?: boolean | undefined;
}

/** A line or a band behind the series. */
export interface LineChartReference {
  label: string;
  from: DateInput;
  /** End of a band. Without it, the reference is a line. */
  to?: DateInput | undefined;
  /** Axis that `from` and `to` are on. Default: `x`. */
  axis?: "x" | "y" | undefined;
}

export type LineChartXFormat =
  Intl.NumberFormatOptions | Intl.DateTimeFormatOptions | ((value: number) => string);
export type LineChartYFormat = Intl.NumberFormatOptions | ((value: number) => string);
/** `hover`: the cursor follows the pointer and goes away with it. `press`: a press moves it, and it stays. */
export type LineChartCursorMode = "hover" | "press";

/** What a LineChart draws. */
export interface LineChartModel {
  series: readonly LineChartSeries[];
  xType?: "number" | "time" | undefined;
  formatX?: LineChartXFormat | undefined;
  formatY?: LineChartYFormat | undefined;
  /** Name of the horizontal axis. It is also before the position at the cursor. */
  xLabel?: string | undefined;
  minY?: number | undefined;
  maxY?: number | undefined;
  references?: readonly LineChartReference[] | undefined;
  /** Distance between two positions of the cursor. Default: the positions of the points. */
  step?: number | undefined;
  /** Shows the names at the lines, where there is space. */
  showLineLabels?: boolean | undefined;
  emptyLabel?: string | undefined;
  locale?: string | undefined;
  timeZone?: string | undefined;
}

/** Size of the plot in widths of the letter M, so that the text fits with every font size. */
export interface LineChartSize {
  width: number;
  height: number;
}

export interface LineChartTick {
  /** Percent from the start or from the top. */
  position: number;
  label: string;
  align: "start" | "center" | "end";
}

/** One line. The paths are for a `viewBox` of `0 0 1000 1000`. */
export interface LineChartLine {
  label: string;
  tone: Tone | undefined;
  muted: boolean;
  /** Number that sets the color and the dash. Undefined for a muted series. */
  slot: number | undefined;
  line: string;
  area: string;
  /** Zero-length segments for values without a neighbor. */
  dots: string;
}

export interface LineChartReferenceDrawing {
  label: string;
  axis: "x" | "y";
  /** Percent from the start or from the top. */
  position: number;
  /** Length of a band in percent. Undefined for a line. */
  size: number | undefined;
  align: "start" | "end";
  /** Whether the text is below a line that is near the top. */
  below: boolean;
  /** Line of text above the plot for a reference on the horizontal axis. */
  row: number;
}

export interface LineChartLineLabel {
  label: string;
  muted: boolean;
  x: number;
  y: number;
  below: boolean;
}

export interface LineChartDrawing {
  lines: readonly LineChartLine[];
  xTicks: readonly LineChartTick[];
  yTicks: readonly LineChartTick[];
  references: readonly LineChartReferenceDrawing[];
  /** Lines of text above the plot. */
  referenceRows: number;
  lineLabels: readonly LineChartLineLabel[];
  /** Positions that the cursor can have. */
  positions: readonly number[];
  /** Letters that the longest value of each series needs, so that the legend does not move. */
  valueWidths: readonly number[];
  /** Reads the values at a position. Null and a position outside of the chart read the last one. */
  read(x: number | null): LineChartReading;
}

export interface LineChartValue {
  label: string;
  tone: Tone | undefined;
  slot: number | undefined;
  text: string;
  /** Percent from the top. Null without a value in the plot. */
  position: number | null;
}

export interface LineChartReading {
  /** Whether the cursor is in the chart. */
  active: boolean;
  /** Index of the nearest entry of `positions`. */
  index: number;
  /** Percent from the start. */
  position: number;
  text: string;
  values: readonly LineChartValue[];
  /** Position and values in one sentence, for assistive technology. */
  valueText: string;
}

/** A narrow plot. The text also fits before the browser has measured the real one. */
export const LINE_CHART_DEFAULT_SIZE: LineChartSize = { width: 20, height: 20 };

const UNITS = 1000;
/** Pairs of a color and a dash that a reader can tell apart. */
const SLOTS = 8;

interface Point {
  x: number;
  y: number | null;
}

const clean = (value: number) => Number(value.toPrecision(12));
const round = (value: number) => Math.round(value * 100) / 100;
const finite = (value: number | null) => value !== null && Number.isFinite(value);

/** Width of a text, a little too large. */
function getTextWidth(text: string): number {
  let width = 0;
  for (const letter of text) width += letter > "\u2e80" ? 1 : /[\s.,:;'|ilj]/u.test(letter) ? 0.34 : 0.62;
  return width;
}

/** The smallest of 1, 2, 2.5, 5, 10, and so on that is not less than the value. */
function getNiceStep(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  const factor = [1, 2, 2.5, 5].find((candidate) => candidate * power >= value * (1 - 1e-9)) ?? 10;
  return clean(factor * power);
}

function getMultiples(start: number, end: number, step: number): number[] {
  const first = Math.ceil(start / step - 1e-9);
  const last = Math.floor(end / step + 1e-9);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => clean((first + index) * step));
}

/** Index of the last entry that is not greater than the value, or -1. */
function findIndex(values: readonly number[], value: number): number {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (values[middle]! <= value) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

function findNearest(values: readonly number[], value: number): number {
  const index = findIndex(values, value);
  if (index < 0) return 0;
  const next = values[index + 1];
  return next !== undefined && next - value < value - values[index]! ? index + 1 : index;
}

/** The position at a part of the width, from 0 to 1. */
export function getLineChartIndex(positions: readonly number[], part: number): number {
  const first = positions[0] ?? 0;
  return findNearest(positions, first + part * ((positions.at(-1) ?? first) - first));
}

/** Adds the points where a segment crosses the limits, so that a line ends exactly at the edge of the plot. */
function addCrossings(run: readonly Point[], min: number, max: number): Point[] {
  const result: Point[] = [];
  run.forEach((point, index) => {
    const before = run[index - 1];
    if (before) {
      const parts = [min, max]
        .map((limit) => (limit - before.y!) / (point.y! - before.y!))
        .filter((part) => part > 0 && part < 1)
        .sort((left, right) => left - right);
      for (const part of parts)
        result.push({
          x: before.x + part * (point.x - before.x),
          y: before.y! + part * (point.y! - before.y!),
        });
    }
    result.push(point);
  });
  return result;
}

function splitRuns(points: readonly Point[], keep: (point: Point) => boolean): Point[][] {
  const runs: Point[][] = [];
  let run: Point[] = [];
  for (const point of points) {
    if (keep(point)) run.push(point);
    else if (run.length > 0) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) runs.push(run);
  return runs;
}

function getValue(points: readonly Point[], xs: readonly number[], x: number): number | null {
  const index = findIndex(xs, x);
  const point = points[index];
  if (!point) return null;
  if (point.x === x) return finite(point.y) ? point.y : null;
  const next = points[index + 1];
  if (!next || !finite(point.y) || !finite(next.y)) return null;
  return point.y! + ((x - point.x) / (next.x - point.x)) * (next.y! - point.y!);
}

interface Formats {
  position(value: number): string;
  tick(tick: TimeTick): string;
  value(value: number): string;
}

/** Clocks with 24 hours write 06:00, the others 6:00 AM. */
const is12Hour = (locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hour12 === true;

function createFormats(model: LineChartModel, positions: readonly number[]): Formats {
  const { formatX, formatY, xType, locale = "en", timeZone = "UTC" } = model;
  const value = typeof formatY === "function" ? formatY : createNumberFormat(locale, formatY);
  const numeric = xType !== "time";
  const createDateFormat = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { timeZone, ...options });
    // Engines use different spaces before "PM", which would break hydration.
    return (time: number) => format.format(time).replaceAll("\u202f", " ");
  };
  const clock = {
    hour: numeric || is12Hour(locale) ? "numeric" : "2-digit",
    minute: "2-digit",
  } as const;
  const ticks = numeric
    ? undefined
    : {
        minute: createDateFormat(clock),
        day: createDateFormat({ day: "numeric", month: "short" }),
        month: createDateFormat({ month: "short" }),
        year: createDateFormat({ year: "numeric" }),
      };
  const tick = ({ time, field }: TimeTick) => ticks![field](time);
  if (typeof formatX === "function") return { position: formatX, tick, value };
  if (numeric)
    return { position: createNumberFormat(locale, formatX as Intl.NumberFormatOptions), tick, value };
  if (formatX) return { position: createDateFormat(formatX as Intl.DateTimeFormatOptions), tick, value };
  const offset = createZoneOffset(timeZone);
  const daily = positions.length > 0 && positions.every((time) => (time + offset(time)) % DAY === 0);
  const long = (positions.at(-1) ?? 0) - (positions[0] ?? 0) > 300 * DAY;
  const options: Intl.DateTimeFormatOptions = daily
    ? { dateStyle: "medium" }
    : {
        ...(long ? { year: "numeric" } : {}),
        day: "numeric",
        month: "short",
        ...clock,
      };
  return { position: createDateFormat(options), tick, value };
}

function createNumberFormat(locale: string, options: Intl.NumberFormatOptions = {}) {
  return (value: number) => formatNumber(value, { locale, ...options });
}

/** At most 200 entries, which is enough to find the longest text. */
function sample<T>(values: readonly T[]): T[] {
  const step = Math.max(1, Math.ceil(values.length / 200));
  return values.filter((_, index) => index % step === 0 || index === values.length - 1);
}

const longest = (texts: readonly string[]) =>
  texts.reduce((length, text) => Math.max(length, Array.from(text).length), 0);

/** Moves the text of the first and the last tick into the plot. */
function placeTicks(ticks: readonly { position: number; label: string }[], width: number): LineChartTick[] {
  return ticks.map(({ position, label }) => {
    const half = getTextWidth(label) / 2;
    const center = (position / 100) * width;
    const align = center - half < -1.5 ? "start" : center + half > width ? "end" : "center";
    return { position: round(position), label, align };
  });
}

function ticksFit(ticks: readonly LineChartTick[], width: number, distance: number): boolean {
  let previousEnd = -Infinity;
  let previousCenter = -Infinity;
  for (const { position, label, align } of ticks) {
    const size = getTextWidth(label);
    const center = (position / 100) * width;
    const start = align === "start" ? center : align === "end" ? center - size : center - size / 2;
    if (start < previousEnd + 1 || center < previousCenter + distance) return false;
    previousEnd = start + size;
    previousCenter = center;
  }
  return true;
}

/**
 * Calculates everything that a LineChart shows. It does not need a browser: without a size, the text fits a narrow
 * plot. Positions are percentages, so that the drawing fills its place before and after the measurement.
 */
export function getLineChartDrawing(
  model: LineChartModel,
  size: LineChartSize = LINE_CHART_DEFAULT_SIZE,
): LineChartDrawing {
  const { emptyLabel = "No data", timeZone = "UTC" } = model;
  const time = model.xType === "time";
  const toX = (value: DateInput) => (time ? toTimestamp(value) : Number(value));
  const width = Math.max(1, size.width);
  const height = Math.max(1, size.height);

  const series = model.series.map((entry) => {
    const points = entry.points.map(({ x, y }): Point => ({ x: toX(x), y: finite(y) ? y : null }));
    return { ...entry, points, xs: points.map(({ x }) => x) };
  });
  const active = series.filter(({ muted }) => !muted);
  const read = active.length > 0 ? active : series;

  let minX = Infinity;
  let maxX = -Infinity;
  let low = Infinity;
  let high = -Infinity;
  for (const { points } of series)
    for (const { x, y } of points) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      if (y === null) continue;
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
  const empty = minX > maxX;
  if (empty) minX = maxX = 0;
  const references = (model.references ?? []).map(({ label, axis = "x", from, to }) => {
    const convert = axis === "x" ? toX : Number;
    return { label, axis, from: convert(from), to: to === undefined ? undefined : convert(to) };
  });
  for (const { axis, from, to } of references) {
    if (axis === "x") continue;
    low = Math.min(low, from, to ?? from);
    high = Math.max(high, from, to ?? from);
  }

  // Values start at zero, unless some are below it.
  let minY = model.minY ?? Math.min(0, low);
  let maxY = model.maxY ?? Math.max(minY < 0 ? 0 : minY, high);
  if (!Number.isFinite(minY)) minY = 0;
  if (!Number.isFinite(maxY) || maxY <= minY) maxY = minY + 1;
  const yStep = getNiceStep((maxY - minY) / Math.min(6, Math.max(1, Math.floor(height / 3))));
  if (model.minY === undefined) minY = clean(Math.floor(minY / yStep + 1e-9) * yStep);
  if (model.maxY === undefined) maxY = clean(Math.ceil(maxY / yStep - 1e-9) * yStep);

  const getX = (x: number) => (maxX > minX ? (x - minX) / (maxX - minX) : 0.5);
  const getY = (y: number) => (maxY - y) / (maxY - minY);
  const unit = ({ x, y }: Point) => `${round(getX(x) * UNITS)} ${round(getY(y!) * UNITS)}`;
  const inside = ({ y }: Point) => y! >= minY - 1e-9 * (maxY - minY) && y! <= maxY + 1e-9 * (maxY - minY);
  const baseline = Math.min(maxY, Math.max(minY, 0));

  let slots = 0;
  const lines = series.map(({ label, tone, muted = false, area = false, points }): LineChartLine => {
    const result: LineChartLine = {
      label,
      tone,
      muted,
      slot: muted ? undefined : (slots++ % SLOTS) + 1,
      line: "",
      area: "",
      dots: "",
    };
    for (const run of splitRuns(points, ({ y }) => y !== null)) {
      const complete = addCrossings(run, minY, maxY);
      for (const part of splitRuns(complete, inside)) {
        if (part.length > 1) result.line += `M${part.map(unit).join("L")}`;
        else if (run.length === 1) result.dots += `M${unit(part[0]!)}h0`;
      }
      if (area && run.length > 1) {
        const edge = complete.map(({ x, y }) => unit({ x, y: Math.min(maxY, Math.max(minY, y!)) }));
        result.area +=
          `M${unit({ x: run[0]!.x, y: baseline })}L${edge.join("L")}` +
          `L${unit({ x: run.at(-1)!.x, y: baseline })}Z`;
      }
    }
    return result;
  });

  let positions: number[] = [];
  if (!empty && model.step !== undefined && model.step > 0) {
    const count = Math.floor((maxX - minX) / model.step + 1e-9);
    positions = Array.from({ length: count + 1 }, (_, index) =>
      // The rounding must not move a position out of the chart.
      Math.min(maxX, Math.max(minX, clean(minX + index * model.step!))),
    );
    if (maxX - positions.at(-1)! > model.step * 1e-6) positions.push(maxX);
  } else if (!empty) {
    positions = Array.from(new Set(read.flatMap(({ xs }) => xs))).sort((left, right) => left - right);
  }
  const formats = createFormats(model, positions);
  const getPositionText = (x: number) => [model.xLabel, formats.position(x)].filter(Boolean).join(" ");

  const yTicks = getMultiples(minY, maxY, yStep).map((value): LineChartTick => ({
    position: round(getY(value) * 100),
    label: formats.value(value),
    align: "center",
  }));
  let xTicks: LineChartTick[] = [];
  if (!empty) {
    const distance = width < 40 ? 4 : 5;
    const limit = width / distance + 1;
    // A tick between two points, such as week 1.5, would have no meaning.
    const smallest = positions.reduce(
      (least, position, index) => (index > 0 ? Math.min(least, position - positions[index - 1]!) : least),
      Infinity,
    );
    const candidates: Iterable<{ position: number; label: string }[]> = time
      ? (function* () {
          for (const ticks of getTimeTicks(minX, maxX, timeZone, limit))
            yield ticks.map((tick) => ({ position: getX(tick.time) * 100, label: formats.tick(tick) }));
        })()
      : (function* () {
          if (maxX === minX) return yield [{ position: 50, label: formats.position(minX) }];
          for (
            let step = getNiceStep(
              Math.max(
                (maxX - minX) / limit,
                model.step === undefined && positions.length > 2 ? smallest : 0,
              ),
            );
            step <= maxX - minX;
            step = getNiceStep(step * 1.01)
          )
            yield getMultiples(minX, maxX, step).map((value) => ({
              position: getX(value) * 100,
              label: formats.position(value),
            }));
        })();
    for (const candidate of candidates) {
      if (candidate.length === 0) break;
      xTicks = placeTicks(candidate, width);
      if (ticksFit(xTicks, width, distance)) break;
      xTicks = xTicks.slice(0, 1);
    }
  }

  const rowEnds: number[] = [];
  const referenceDrawings: LineChartReferenceDrawing[] = [];
  for (const { label, axis, from, to } of references) {
    const [min, max] = axis === "x" ? [minX, maxX] : [minY, maxY];
    const start = Math.min(from, to ?? from);
    const end = Math.max(from, to ?? from);
    if (empty || !(start <= max && end >= min)) continue;
    const toPart = axis === "x" ? getX : getY;
    const edges = [toPart(Math.max(min, start)) * 100, toPart(Math.min(max, end)) * 100];
    const position = Math.min(...edges);
    const drawing: LineChartReferenceDrawing = {
      label,
      axis,
      position: round(position),
      size: to === undefined ? undefined : round(Math.max(...edges) - position),
      align: "start",
      below: axis === "y" && position < 10,
      row: 0,
    };
    if (axis === "x") {
      const text = getTextWidth(label) + 1;
      const at = (position / 100) * width;
      if (at + text > width) drawing.align = "end";
      const left = drawing.align === "end" ? at - text : at;
      const free = rowEnds.findIndex((rowEnd) => rowEnd <= left);
      drawing.row = free < 0 ? rowEnds.length : free;
      rowEnds[drawing.row] = left + text;
    }
    referenceDrawings.push(drawing);
  }

  const lineLabels: LineChartLineLabel[] = [];
  if (model.showLineLabels) {
    const boxes: { x: number; y: number; half: number }[] = [];
    for (const { label, muted = false, points } of [...active, ...series.filter((entry) => entry.muted)]) {
      const half = getTextWidth(label) / 2 + 0.5;
      // The name is at the highest point, but not at the edge.
      let best: { x: number; y: number } | undefined;
      for (const point of points) {
        if (point.y === null || !inside(point)) continue;
        const x = getX(point.x) * width;
        const y = getY(point.y) * height;
        if (x >= half && x <= width - half && (!best || y < best.y)) best = { x, y };
      }
      if (!best) continue;
      const below = best.y < 1.5;
      const box = { x: best.x, y: best.y + (below ? 1 : -1), half };
      if (
        boxes.some(
          (other) => Math.abs(other.x - box.x) < other.half + half && Math.abs(other.y - box.y) < 1.4,
        )
      )
        continue;
      boxes.push(box);
      lineLabels.push({
        label,
        muted,
        x: round((best.x / width) * 100),
        y: round((best.y / height) * 100),
        below,
      });
    }
  }

  const readAt = (x: number | null): LineChartReading => {
    const within = x !== null && !empty && x >= minX && x <= maxX;
    const at = within ? x : (positions.at(-1) ?? 0);
    const text = empty ? "" : getPositionText(at);
    const values = read.map(({ label, tone, points, xs }): LineChartValue => {
      const value = empty ? null : getValue(points, xs, at);
      return {
        label,
        tone,
        slot: lines[series.findIndex((entry) => entry.points === points)]!.slot,
        text: value === null ? emptyLabel : formats.value(clean(value)),
        position: value !== null && inside({ x: at, y: value }) ? round(getY(value) * 100) : null,
      };
    });
    return {
      active: within,
      index: findNearest(positions, at),
      position: round(getX(at) * 100),
      text,
      values,
      valueText: `${text}: ${values.map((value) => `${value.label} ${value.text}`).join(", ")}`,
    };
  };

  return {
    // The quiet lines are behind the others.
    lines: [...lines].sort((left, right) => Number(right.muted) - Number(left.muted)),
    xTicks,
    yTicks,
    references: referenceDrawings,
    referenceRows: rowEnds.length,
    lineLabels,
    positions,
    valueWidths: read.map(({ points }) =>
      longest(sample(points).map(({ y }) => (y === null ? emptyLabel : formats.value(y)))),
    ),
    read: readAt,
  };
}
