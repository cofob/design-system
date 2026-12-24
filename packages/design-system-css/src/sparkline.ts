export interface SparklineOptions {
  /** Value at the bottom edge. Default: the smallest value. */
  min?: number | undefined;
  /** Value at the top edge. Default: the largest value. */
  max?: number | undefined;
}

/** SVG path data for a `viewBox` of `0 0 100 32`. */
export interface SparklinePaths {
  line: string;
  area: string;
  /** Zero-length segments for values without a neighbor. Round line caps show them as dots. */
  points: string;
}

const WIDTH = 100;
const HEIGHT = 32;
/** Room for half of the line width. */
const PADDING = 2;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Draws the values from the start to the end. `null` and values that are not finite make a gap. */
export function getSparklinePaths(
  values: readonly (number | null)[],
  options: SparklineOptions = {},
): SparklinePaths {
  let min = options.min ?? Infinity;
  let max = options.max ?? -Infinity;
  for (const value of values) {
    if (value === null || !Number.isFinite(value)) continue;
    if (options.min === undefined) min = Math.min(min, value);
    if (options.max === undefined) max = Math.max(max, value);
  }
  const y = (value: number) => {
    const ratio = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0.5;
    return round(HEIGHT - PADDING - ratio * (HEIGHT - 2 * PADDING));
  };
  const x = (index: number) => (values.length > 1 ? round((index / (values.length - 1)) * WIDTH) : WIDTH / 2);

  const paths: SparklinePaths = { line: "", area: "", points: "" };
  let run: string[] = [];
  let start = 0;
  const finishRun = () => {
    if (run.length === 1) paths.points += `M${run[0]}h0`;
    if (run.length > 1) {
      const line = `M${run.join("L")}`;
      paths.line += line;
      paths.area += `${line}V${HEIGHT}H${x(start)}Z`;
    }
    run = [];
  };
  values.forEach((value, index) => {
    if (value === null || !Number.isFinite(value)) {
      finishRun();
      return;
    }
    if (run.length === 0) start = index;
    run.push(`${x(index)} ${y(value)}`);
  });
  finishRun();
  return paths;
}
