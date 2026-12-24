import { cableColors, caseColors, find, keycapSets, type Configuration } from "../config/options";
import { getHalves, type Half, type Key } from "../layout/layout";
import type { Cache } from "./cache";
import { getSwitch } from "../switches/switches";
import {
  multiply,
  rotationY,
  rotationZ,
  scaling,
  subtract,
  toLinear,
  transform,
  translation,
  type Mat4,
  type Vec3,
} from "./math";
import {
  createKeycap,
  createSlab,
  createTube,
  cylinder,
  merge,
  move,
  roundedBox,
  smoothPath,
  type Mesh,
} from "./meshes";
import type { MaterialName } from "./shaders";
import { drawCircuitBoard, drawLegends, drawPlate } from "./textures";

/** Layers of one half, from the bottom to the top, with the distance that they move in the exploded view. */
export const layers = [
  { id: "case", lift: 0, y: 4 },
  { id: "foam", lift: 18, y: 6 },
  { id: "board", lift: 32, y: 8 },
  { id: "plate", lift: 46, y: 12 },
  { id: "switches", lift: 62, y: 18 },
  { id: "keycaps", lift: 84, y: 24 },
] as const;
export type LayerId = (typeof layers)[number]["id"];

export interface Instance {
  matrix: Mat4;
  color: Vec3;
  roughness: number;
  /** Values of the material: legend color and cell, or the center of the texture. */
  extra: [number, number, number, number];
}

/** State that changes in each frame. */
export interface Motion {
  /** From 0 to 1. */
  explode: number;
  getDepth: (code: string) => number;
}

export interface Part {
  mesh: Mesh;
  material: MaterialName;
  texture?: HTMLCanvasElement;
  getInstances: (motion: Motion) => Instance[];
}

export type TargetName = "left" | "thumbs" | "knob" | "engraving";

export interface Scene {
  parts: Part[];
  halves: [Half, Half];
  /** Size of the whole keyboard in millimeters. */
  width: number;
  depth: number;
  getHalfMatrix: (side: Half["side"], explode: number) => Mat4;
  getKeyMatrix: (key: Key, motion: Motion) => Mat4;
  getTarget: (name: TargetName, explode: number) => Vec3;
}

const GAP = 58;
const FEET = 2;
const PLATE_TOP = 12;
const CAP_BOTTOM = PLATE_TOP + 5.6;
const SPLAY = 0.13;
/** Space below the case in the exploded view, so that the feet are visible. */
const EXPLODED_BASE = 16;

const noExtra: Instance["extra"] = [0, 0, 0, 0];
const caseMaterials = { aluminum: "metal", wood: "wood", nylon: "nylon" } as const;

function getLift(id: LayerId, explode: number) {
  return layers.find((layer) => layer.id === id)!.lift * explode;
}

export function createScene(config: Configuration, cache: Cache): Scene {
  const halves = getHalves(config.layout);
  const [left] = halves;
  const tent = (config.tent * Math.PI) / 180;
  const placeX = left.width / 2 + GAP / 2;
  const base = Math.sin(tent) * (left.width / 2 + 7) + FEET;
  const set = find(keycapSets, config.keycaps);
  const keySwitch = getSwitch(config.switch);
  const caseHex = find(caseColors[config.material], config.color).hex;
  const caseColor = toLinear(caseHex);
  const plateColor = config.material === "aluminum" ? caseColor : toLinear("#2b2c30");
  // A dark plate gets a light engraving.
  const engravingTone = plateColor[0] + plateColor[1] + plateColor[2] < 0.35 ? 9 : 0.16;

  function getHalfMatrix(side: Half["side"], explode: number) {
    const sign = side === "left" ? -1 : 1;
    const half = side === "left" ? halves[0] : halves[1];
    // In the exploded view the camera shows the left half. The right half moves away.
    const x = sign * placeX + (side === "right" ? explode * 420 : 0);
    return multiply(
      translation(x, base + explode * EXPLODED_BASE, 0),
      rotationY(sign * SPLAY),
      rotationZ(-sign * tent),
      translation(-half.center.x, 0, -half.center.z),
    );
  }

  const layerMatrix = (half: Half, layer: LayerId, explode: number) =>
    multiply(getHalfMatrix(half.side, explode), translation(0, getLift(layer, explode), 0));

  const keyPlace = (key: Key, layer: LayerId, y: number, explode: number) =>
    multiply(
      getHalfMatrix(key.half, explode),
      translation(key.x, y + getLift(layer, explode), key.z),
      rotationY(-key.angle),
    );

  const getKeyMatrix = (key: Key, { explode, getDepth }: Motion) =>
    keyPlace(key, "keycaps", CAP_BOTTOM - getDepth(key.code) * (keySwitch.travel - 0.2), explode);

  const parts: Part[] = [];
  const keys = halves.flatMap((half) => half.keys);
  const atlas = cache("legends", `${config.layout} ${config.legends} ${config.letters}`, () =>
    drawLegends(keys, config.legends, config.letters),
  );
  const capColors = {
    letter: [toLinear(set.letter), toLinear(set.legend)],
    modifier: [toLinear(set.modifier), toLinear(set.modifierLegend)],
    thumb: [toLinear(set.modifier), toLinear(set.modifierLegend)],
    accent: [toLinear(set.accent), toLinear(set.accentLegend)],
  };
  for (let row = 0; row < 5; row++) {
    const rowKeys = keys.filter((key) => key.row === row);
    if (rowKeys.length === 0) continue;
    parts.push({
      mesh: cache(`keycap ${row}`, config.profile, () => createKeycap(config.profile, row)),
      material: "keycap",
      texture: atlas.canvas,
      getInstances: (motion) =>
        rowKeys.map((key) => {
          const kind = key.code === "Space" || key.code === "Enter" ? "accent" : key.kind;
          const [color, legend] = capColors[kind];
          return {
            matrix: getKeyMatrix(key, motion),
            color,
            roughness: 0.5,
            extra: [...legend, atlas.cells.get(key.code)!],
          };
        }),
    });
  }

  parts.push(
    {
      mesh: cache("switch housing", "", () =>
        merge(
          roundedBox([
            [6.6, 6.6, 0.6, -5],
            [6.95, 6.95, 0.6, -1.5],
            [6.95, 6.95, 0.6, 0],
            [7.8, 7.8, 0.9, 0],
            [7.8, 7.8, 0.9, 0.9],
            [6.9, 6.7, 1.2, 4.6],
            [5.4, 5.2, 1.4, 5.4],
          ]),
          ...[-5.1, 0, 5.1].map((x, index) =>
            move(cylinder(index === 1 ? 1.9 : 0.8, -8, -5, 0.2, 16), x, 0, 0),
          ),
        ),
      ),
      material: "matte",
      getInstances: ({ explode }) =>
        keys.map((key) => ({
          matrix: keyPlace(key, "switches", PLATE_TOP, explode),
          color: [0.035, 0.036, 0.04],
          roughness: 0.38,
          extra: noExtra,
        })),
    },
    {
      mesh: cache("switch stem", "", () =>
        merge(
          roundedBox([
            [2, 0.6, 0.15, 0],
            [2, 0.6, 0.15, 8.6],
          ]),
          roundedBox([
            [0.6, 2, 0.15, 0],
            [0.6, 2, 0.15, 8.6],
          ]),
          roundedBox([
            [3.4, 2.5, 0.4, 0],
            [3.4, 2.5, 0.4, 5.6],
          ]),
        ),
      ),
      material: "matte",
      getInstances: ({ explode, getDepth }) =>
        keys.map((key) => ({
          matrix: keyPlace(key, "switches", PLATE_TOP + 0.4 - getDepth(key.code) * keySwitch.travel, explode),
          color: toLinear(keySwitch.color),
          roughness: 0.4,
          extra: noExtra,
        })),
    },
  );

  for (const half of halves) {
    const { hull, center } = half;
    const engraving = half.side === "left" ? config.engraving.trim() : "";
    const plate = cache(`plate ${half.side}`, `${config.layout} ${hasKnob(half)} ${engraving}`, () =>
      drawPlate(half, engraving, hasKnob(half)),
    );
    const slab = (name: string, levels: [number, number][]) =>
      cache(`${name} ${half.side}`, config.layout, () => createSlab(hull, center, levels));
    const place = [center.x, center.z] as const;
    parts.push(
      {
        mesh: slab("case mesh", [
          [5.4, 0],
          [6.8, 1.6],
          [7.2, 3],
          [7.2, 13.2],
          [6.9, 14.3],
          [6.1, 15],
          [4.7, 15],
          [4.6, 14.8],
          [4.6, 2.4],
        ]),
        material: caseMaterials[config.material],
        getInstances: ({ explode }) => [
          { matrix: layerMatrix(half, "case", explode), color: caseColor, roughness: 0.46, extra: noExtra },
        ],
      },
      {
        mesh: slab("foam mesh", [
          [4.2, 3.4],
          [4.2, 6],
        ]),
        material: "plate",
        texture: plate,
        getInstances: ({ explode }) => [
          {
            matrix: layerMatrix(half, "foam", explode),
            color: [0.05, 0.05, 0.055],
            roughness: 0.95,
            extra: [...place, 0, 1],
          },
        ],
      },
      {
        mesh: slab("board mesh", [
          [4.2, 6.4],
          [4.2, 8],
        ]),
        material: "board",
        texture: cache(`board ${half.side}`, config.layout, () => drawCircuitBoard(half, config.layout)),
        getInstances: ({ explode }) => [
          {
            matrix: layerMatrix(half, "board", explode),
            color: toLinear("#15382f"),
            roughness: 0.4,
            extra: [...place, 0, 1],
          },
        ],
      },
      {
        mesh: slab("plate mesh", [
          [4.2, 10.5],
          [4.4, 10.7],
          [4.4, PLATE_TOP - 0.2],
          [4.2, PLATE_TOP],
        ]),
        material: "plate",
        texture: plate,
        getInstances: ({ explode }) => [
          {
            matrix: layerMatrix(half, "plate", explode),
            color: plateColor,
            roughness: 0.58,
            extra: [...place, config.material === "aluminum" ? 1 : 0, engravingTone],
          },
        ],
      },
    );
  }

  if (config.knob) {
    const [, right] = halves;
    parts.push({
      mesh: cache("knob", "", createKnob),
      material: "metal",
      getInstances: ({ explode }) => [
        {
          matrix: multiply(
            layerMatrix(right, "keycaps", explode),
            translation(right.knob.x, PLATE_TOP - 1.4, right.knob.z),
          ),
          color: config.material === "aluminum" ? caseColor : toLinear("#b9bcc0"),
          roughness: 0.26,
          extra: noExtra,
        },
      ],
    });
  }

  parts.push(createFeet());
  parts.push(...createCables());

  function hasKnob(half: Half) {
    return config.knob && half.side === "right";
  }

  /** The feet at the inner side are as long as the tent angle needs. */
  function createFeet(): Part {
    const places = halves.flatMap((half) => {
      const mirror = half.side === "left" ? 1 : -1;
      const inner = half.center.x + mirror * (half.width / 2 - 20);
      const outer = half.center.x - mirror * (half.width / 2 - 8);
      return [
        [inner, half.knob.z + 6],
        [inner, half.center.z + half.depth / 2 - 14],
        [outer, half.center.z - 24],
        [outer, half.center.z + 18],
      ].map(([x, z]) => transform(getHalfMatrix(half.side, 0), [x, 0.8, z]));
    });
    return {
      mesh: cache("foot", "", () => cylinder(5, 0, 1, 0, 32)),
      material: "matte",
      getInstances: ({ explode }) =>
        places.map(([x, height, ,], index) => ({
          matrix: multiply(
            translation(x + (index > 3 ? explode * 420 : 0), 0, places[index][2]),
            scaling(1, height, 1),
          ),
          color: [0.03, 0.03, 0.032],
          roughness: 0.8,
          extra: noExtra,
        })),
    };
  }

  function createCables(): Part[] {
    if (config.cable === "wireless") return [];
    const at = (side: Half["side"], point: Vec3): Vec3 =>
      transform(getHalfMatrix(side, 0), point).slice(0, 3) as Vec3;
    const plug = (half: Half, x: number, z: number) => at(half.side, [x, 7, z]);
    const [leftHalf, rightHalf] = halves;
    const inner = leftHalf.knob.x + 9;
    const bridge = [
      plug(leftHalf, inner + 2, leftHalf.knob.z - 3),
      plug(leftHalf, inner + 15, leftHalf.knob.z - 3.6),
      [0, 4, leftHalf.knob.z - leftHalf.center.z + 6],
      plug(rightHalf, -inner - 15, rightHalf.knob.z - 3.6),
      plug(rightHalf, -inner - 2, rightHalf.knob.z - 3),
    ] as Vec3[];
    const back = leftHalf.center.z - leftHalf.depth / 2;
    const start = plug(leftHalf, 57, back - 4);
    const [x, , z] = start;
    const usb: Vec3[] = [
      start,
      plug(leftHalf, 57, back - 24),
      [x + 14, 2.2, z - 48],
      [x + 52, 2.2, z - 74],
      [x + 130, 2.2, z - 82],
      [x + 215, 2.2, z - 96],
      [x + 262, 2.2, z - 180],
      [x + 230, 2.2, z - 700],
      [x + 180, 2.2, z - 2600],
    ];
    const path = smoothPath(usb, 24);
    const color = toLinear(find(cableColors, config.cableColor).hex);
    const slide = ({ explode }: Motion) => translation(0, 0, -260 * explode);
    const fabric = (points: Vec3[]): Part => ({
      mesh: createTube(points, 2),
      material: "fabric",
      getInstances: (motion) => [{ matrix: slide(motion), color, roughness: 0.9, extra: noExtra }],
    });
    const plugs = [
      [bridge[0], bridge[1]],
      [bridge[4], bridge[3]],
      [usb[0], usb[1]],
    ].map(([from, to]) => {
      const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      const end = from.map((value, axis) => value + ((to[axis] - value) * 11) / length) as Vec3;
      return createTube([from, end], 4, 20);
    });
    return [
      fabric(smoothPath(bridge, 20)),
      ...(config.cable === "coiled" ? [fabric(coil(path, 190, 380))] : [fabric(path)]),
      {
        mesh: merge(...plugs),
        material: "matte",
        getInstances: (motion) => [
          { matrix: slide(motion), color: [0.04, 0.04, 0.045], roughness: 0.45, extra: noExtra },
        ],
      },
    ];
  }

  return {
    parts,
    halves,
    width: left.width * 2 + GAP + 14,
    depth: left.depth + 14,
    getHalfMatrix,
    getKeyMatrix,
    getTarget(name, explode) {
      const { center, engraving, keys: leftKeys } = halves[0];
      const thumb = leftKeys.at(-2)!;
      const { knob } = halves[1];
      const point = {
        left: [center.x, 14 + explode * 48, center.z],
        thumbs: [thumb.x, 18, thumb.z - 12],
        knob: [knob.x, 18, knob.z],
        engraving: [engraving.x + 26, PLATE_TOP, engraving.z - 8],
      }[name] as Vec3;
      return transform(getHalfMatrix(name === "knob" ? "right" : "left", explode), point).slice(0, 3) as Vec3;
    },
  };
}

function createKnob() {
  const ridges = Array.from({ length: 30 }, (_, index) => {
    const angle = (index / 30) * 2 * Math.PI;
    return move(cylinder(0.55, 6.2, 16.4, 0.3, 8), Math.cos(angle) * 7.7, 0, Math.sin(angle) * 7.7);
  });
  return merge(cylinder(8.4, 2.6, 5.2, 0.5, 64), cylinder(7.8, 5, 17.4, 0.9, 64), ...ridges);
}

/** Winds a path that lies on the table around itself between two distances from its start. */
function coil(path: Vec3[], from: number, to: number): Vec3[] {
  const radius = 8;
  const turns = 26;
  const steps = turns * 18;
  const distances = [0];
  for (let index = 1; index < path.length; index++)
    distances.push(distances[index - 1] + Math.hypot(...subtract(path[index], path[index - 1])));
  const at = (distance: number): Vec3 => {
    const index = distances.findLastIndex((start) => start <= distance);
    const part = (distance - distances[index]) / (distances[index + 1] - distances[index]);
    return path[index].map((value, axis) => value + (path[index + 1][axis] - value) * part) as Vec3;
  };
  const wound = Array.from({ length: steps + 1 }, (_, step): Vec3 => {
    const t = step / steps;
    const center = at(from + (to - from) * t);
    const next = at(from + (to - from) * t + 2);
    const [dx, dz] = [next[0] - center[0], next[2] - center[2]];
    const length = Math.hypot(dx, dz);
    const angle = t * turns * 2 * Math.PI - Math.PI / 2;
    const size = radius * Math.min(1, t * turns, (1 - t) * turns);
    const across = Math.cos(angle) * size;
    return [
      center[0] - (dz / length) * across,
      center[1] + size + Math.sin(angle) * size,
      center[2] + (dx / length) * across,
    ];
  });
  return [
    ...path.filter((_, index) => distances[index] < from),
    ...wound,
    ...path.filter((_, index) => distances[index] > to),
  ];
}
