export interface NumberStepOptions {
  min?: number | undefined;
  max?: number | undefined;
  /** Step size. `"any"` steps by 1 and skips step alignment, like the native attribute. */
  step?: number | "any" | undefined;
  /** Value that valid steps are counted from when `min` is not set. */
  base?: number | null | undefined;
}

export interface NumberMoveOptions extends NumberStepOptions {
  /** Accepts numbers between two steps, so that a move adds to the number and does not align it. */
  free?: boolean | undefined;
  /** Largest number of decimals. */
  maximumFractionDigits?: number | undefined;
}

export function finite(value: number | null | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function decimalPlaces(value: number): number {
  const [coefficient = "", exponent = "0"] = String(value).split("e");
  return Math.max(0, (coefficient.split(".")[1]?.length ?? 0) - Number(exponent));
}

function stepSize(step: NumberStepOptions["step"]): number {
  return typeof step === "number" && Number.isFinite(step) && step > 0 ? step : 1;
}

function stepBase(options: NumberStepOptions): number {
  return finite(options.min) ?? finite(options.base) ?? 0;
}

/** Whole-number arithmetic at the shared decimal precision keeps 0.1 + 0.2 at 0.3. */
function decimalScale(...values: number[]): {
  toUnits(value: number): number;
  fromUnits(units: number): number;
} {
  const factor = 10 ** Math.max(...values.map(decimalPlaces));
  return {
    toUnits: (value) => Math.round(value * factor),
    fromUnits: (units) => units / factor,
  };
}

function modulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

/** Limits a number to `min` and to the highest value that is reachable by `step` below `max`. */
export function clampNumber(value: number, options: NumberStepOptions = {}): number {
  const min = finite(options.min);
  const max = finite(options.max);
  if (min !== undefined && max !== undefined && min > max) return value;
  if (min !== undefined && value < min) return min;
  if (max === undefined || value <= max) return value;
  if (options.step === "any") return max;

  const step = stepSize(options.step);
  const base = stepBase(options);
  const scale = decimalScale(max, step, base);
  const units = scale.toUnits(max);
  const aligned = scale.fromUnits(units - modulo(units - scale.toUnits(base), scale.toUnits(step)));
  return min !== undefined && aligned < min ? max : aligned;
}

/** Moves a number by one step with the alignment and limits of a native number input. */
export function stepNumber(value: number | null, direction: 1 | -1, options: NumberStepOptions = {}): number {
  const current = finite(value) ?? 0;
  const step = stepSize(options.step);
  const base = stepBase(options);
  const scale = decimalScale(current, step, base);
  const units = scale.toUnits(current);
  const stepUnits = scale.toUnits(step);
  const remainder = options.step === "any" ? 0 : modulo(units - scale.toUnits(base), stepUnits);
  const nextUnits =
    remainder === 0 ? units + direction * stepUnits : units - remainder + (direction > 0 ? stepUnits : 0);
  const next = clampNumber(scale.fromUnits(nextUnits), options);
  // A value beyond a limit must not jump against the requested direction.
  return value !== null && (next - current) * direction < 0 ? current : next;
}

/** Rounds a finished number to the allowed decimals and applies the limits. */
export function settleNumber(value: number, options: NumberMoveOptions = {}): number {
  const { free, maximumFractionDigits: digits, ...limits } = options;
  // `+ 0` turns -0 into 0.
  const rounded = digits === undefined ? value : Number(value.toFixed(digits)) + 0;
  return clampNumber(rounded, free ? { ...limits, step: "any" } : limits);
}

/**
 * Moves a number by several steps. A tenth of a step is possible only if the field accepts numbers between two
 * steps. Otherwise the move ends on a valid step.
 */
export function moveNumber(value: number | null, steps: number, options: NumberMoveOptions = {}): number {
  const direction = steps < 0 ? -1 : 1;
  const size = stepSize(options.step);
  const free = options.free ?? options.step === "any";
  const add = (from: number, count: number) => {
    const [sizeScale, countScale] = [decimalScale(size), decimalScale(count)];
    const change = sizeScale.fromUnits(
      countScale.fromUnits(sizeScale.toUnits(size) * countScale.toUnits(count)),
    );
    const scale = decimalScale(from, change);
    return scale.fromUnits(scale.toUnits(from) + scale.toUnits(change));
  };
  if (!free) {
    const first = stepNumber(value, direction, options);
    const more = Math.max(0, Math.round(Math.abs(steps)) - 1);
    return more === 0 ? first : settleNumber(add(first, direction * more), options);
  }
  const current = finite(value) ?? 0;
  const next = settleNumber(add(current, steps), { ...options, free });
  // A value beyond a limit must not jump against the requested direction.
  return value !== null && (next - current) * direction < 0 ? current : next;
}

/** Steps for an arrow key: ten with Shift, a tenth with Alt. Other keys give 0. */
export function numberKeySteps(
  event: Pick<KeyboardEvent, "key" | "shiftKey" | "altKey" | "ctrlKey" | "metaKey">,
): number {
  if (event.ctrlKey || event.metaKey) return 0;
  return scaleSteps(event.key === "ArrowUp" ? 1 : event.key === "ArrowDown" ? -1 : 0, event);
}

/** Ten times the steps with Shift, a tenth with Alt. */
export function scaleSteps(steps: number, event: { shiftKey: boolean; altKey: boolean }): number {
  if (event.shiftKey) return steps * 10;
  return event.altKey ? steps / 10 : steps;
}

/** The number and its unit for screen readers, such as "45°" or "10 mm". */
export function numberValueText(text: string, unit: string): string {
  return /^\p{L}/u.test(unit) ? `${text} ${unit}` : `${text}${unit}`;
}

/** Calculates text such as `1.5 / 2` or `(2 + 3) * 4`. A comma is a decimal point. Returns null for other text. */
export function calculateNumber(text: string): number | null {
  if (text.length > 200) return null;
  const tokens =
    text
      .replaceAll(",", ".")
      .replaceAll("−", "-")
      .replaceAll("×", "*")
      .replaceAll("÷", "/")
      .match(/(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?|\S/giu) ?? [];
  let position = 0;
  const factor = (): number => {
    const token = tokens[position++];
    if (token === "-") return -factor();
    if (token === "+") return factor();
    if (token !== "(") return token === undefined ? NaN : Number(token);
    const value = sum();
    return tokens[position++] === ")" ? value : NaN;
  };
  const product = (): number => {
    let value = factor();
    while (tokens[position] === "*" || tokens[position] === "/")
      value = tokens[position++] === "*" ? value * factor() : value / factor();
    return value;
  };
  const sum = (): number => {
    let value = product();
    while (tokens[position] === "+" || tokens[position] === "-")
      value = tokens[position++] === "+" ? value + product() : value - product();
    return value;
  };
  const result = sum();
  // 15 digits remove binary rounding errors: 0.1 + 0.2 is 0.3.
  return position === tokens.length && Number.isFinite(result) ? Number(result.toPrecision(15)) + 0 : null;
}
