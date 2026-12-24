/** Positions in millimeters, seen from above: x to the right, z to the user. */
export interface Key {
  /** `KeyboardEvent.code` of the same position on a normal keyboard. */
  code: string;
  half: "left" | "right";
  x: number;
  z: number;
  /** Clockwise, in radians. */
  angle: number;
  /** 0 is the number row, 4 is the thumb row. */
  row: number;
  kind: "letter" | "modifier" | "thumb";
}

export interface Point {
  x: number;
  z: number;
}

export interface Half {
  side: "left" | "right";
  keys: Key[];
  /** Convex polygon around the key fields, counterclockwise from above. */
  hull: Point[];
  knob: Point;
  engraving: Point;
  center: Point;
  width: number;
  depth: number;
}

export type LayoutId = "36" | "42" | "56";

export const PITCH = 19.05;

const leftColumns = [
  { codes: ["Backquote", "Tab", "CapsLock", "ShiftLeft"], offset: 11 },
  { codes: ["Digit1", "KeyQ", "KeyA", "KeyZ"], offset: 11 },
  { codes: ["Digit2", "KeyW", "KeyS", "KeyX"], offset: 3 },
  { codes: ["Digit3", "KeyE", "KeyD", "KeyC"], offset: -4 },
  { codes: ["Digit4", "KeyR", "KeyF", "KeyV"], offset: 0 },
  { codes: ["Digit5", "KeyT", "KeyG", "KeyB"], offset: 4 },
];
const rightColumns = [
  ["Minus", "BracketLeft", "Quote", "ShiftRight"],
  ["Digit0", "KeyP", "Semicolon", "Slash"],
  ["Digit9", "KeyO", "KeyL", "Period"],
  ["Digit8", "KeyI", "KeyK", "Comma"],
  ["Digit7", "KeyU", "KeyJ", "KeyM"],
  ["Digit6", "KeyY", "KeyH", "KeyN"],
];
/** From the outer key to the inner key. The first one is only on the largest layout. */
const thumbs = {
  left: ["MetaLeft", "ControlLeft", "AltLeft", "Space"],
  right: ["Delete", "AltRight", "Backspace", "Enter"],
};

const THUMB_RADIUS = 92;

function createKeys(layout: LayoutId, side: Half["side"]): Key[] {
  const firstColumn = layout === "36" ? 1 : 0;
  const firstRow = layout === "56" ? 0 : 1;
  const mirror = side === "left" ? 1 : -1;
  const keys: Key[] = [];
  leftColumns.forEach((column, index) => {
    if (index < firstColumn) return;
    const codes = side === "left" ? column.codes : rightColumns[index];
    codes.forEach((code, row) => {
      if (row < firstRow) return;
      const kind = index === 0 ? "modifier" : "letter";
      const z = (row - 1) * PITCH + column.offset;
      keys.push({ code, half: side, x: mirror * index * PITCH, z, angle: 0, row, kind });
    });
  });
  const thumbCodes = layout === "56" ? thumbs[side] : thumbs[side].slice(1);
  const firstAngle = layout === "56" ? -0.17 : 0.05;
  const arcCenter = { x: 4 * PITCH - 3, z: 2 * PITCH + 22 + THUMB_RADIUS };
  thumbCodes.forEach((code, index) => {
    const angle = firstAngle + (index * 20) / THUMB_RADIUS;
    keys.push({
      code,
      half: side,
      x: mirror * (arcCenter.x + THUMB_RADIUS * Math.sin(angle)),
      z: arcCenter.z - THUMB_RADIUS * Math.cos(angle),
      angle: mirror * angle,
      row: 4,
      kind: "thumb",
    });
  });
  return keys;
}

function keyCorners({ x, z, angle }: Key): Point[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const size = PITCH / 2;
  return [
    [-size, -size],
    [size, -size],
    [size, size],
    [-size, size],
  ].map(([dx, dz]) => ({ x: x + dx * cos - dz * sin, z: z + dx * sin + dz * cos }));
}

/** Monotone chain. The result is counterclockwise seen from above. */
function convexHull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.z - b.z);
  const turn = (a: Point, b: Point, c: Point) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  const chain = (list: Point[]) => {
    const result: Point[] = [];
    for (const point of list) {
      while (result.length > 1 && turn(result.at(-2)!, result.at(-1)!, point) >= -0.01) result.pop();
      result.push(point);
    }
    return result.slice(0, -1);
  };
  return [...chain(sorted), ...chain(sorted.reverse())];
}

function createHalf(layout: LayoutId, side: Half["side"]): Half {
  const mirror = side === "left" ? 1 : -1;
  const keys = createKeys(layout, side);
  const outer = layout === "36" ? PITCH : 0;
  const knob = { x: mirror * (6 * PITCH + 1.5), z: 12 };
  // The strip below the outer columns, where the engraving is.
  const strip = { x: mirror * (outer - PITCH / 2), z: 2 * PITCH + 11 + PITCH / 2 + 13 };
  const hull = convexHull([...keys.flatMap(keyCorners), { x: knob.x + mirror * 9, z: knob.z - 11 }, strip]);
  const xs = hull.map(({ x }) => x);
  const zs = hull.map(({ z }) => z);
  const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return {
    side,
    keys,
    hull,
    knob,
    engraving: { x: strip.x + mirror * 2, z: strip.z - 5.2 },
    center: { x: (left + right) / 2, z: (back + front) / 2 },
    width: right - left,
    depth: front - back,
  };
}

const cache = new Map<LayoutId, [Half, Half]>();

export function getHalves(layout: LayoutId): [Half, Half] {
  let halves = cache.get(layout);
  if (!halves) {
    halves = [createHalf(layout, "left"), createHalf(layout, "right")];
    cache.set(layout, halves);
  }
  return halves;
}

/** Moves each side of a convex polygon outwards and rounds the corners. All results have the same point count. */
export function offsetHull(hull: Point[], distance: number, segments = 6): Point[] {
  const normals = hull.map((point, index) => {
    const next = hull[(index + 1) % hull.length];
    return Math.atan2(next.x - point.x, point.z - next.z);
  });
  return hull.flatMap(({ x, z }, index) => {
    const from = normals[(index + hull.length - 1) % hull.length];
    let sweep = normals[index] - from;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    while (sweep < -Math.PI) sweep += 2 * Math.PI;
    return Array.from({ length: segments }, (_, step) => {
      const angle = from + (sweep * step) / (segments - 1);
      return { x: x + Math.cos(angle) * distance, z: z + Math.sin(angle) * distance };
    });
  });
}
