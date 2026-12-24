import { createObject } from "./create";
import type { ObjectKind, SceneObject } from "./types";

type Part = [kind: ObjectKind, name: string, values: Partial<SceneObject>];

/** A group with parts. The material names are resolved by the caller. */
export interface Prefab {
  id: string;
  name: string;
  parts: readonly Part[];
}

export const prefabs: readonly Prefab[] = [
  {
    id: "lamp",
    name: "Street lamp",
    parts: [
      [
        "cylinder",
        "Pole",
        { position: [0, 1.6, 0], scale: [0.09, 3.2, 0.09], segments: 12, material: "Steel" },
      ],
      ["box", "Arm", { position: [0.35, 3.2, 0], scale: [0.8, 0.07, 0.07], material: "Steel" }],
      ["box", "Lamp head", { position: [0.7, 3.12, 0], scale: [0.36, 0.08, 0.18], material: "Light panel" }],
    ],
  },
  {
    id: "tree",
    name: "Tree",
    parts: [
      ["cylinder", "Trunk", { position: [0, 0.5, 0], scale: [0.2, 1, 0.2], segments: 10, material: "Wood" }],
      [
        "cone",
        "Lower branches",
        { position: [0, 1.5, 0], scale: [1.4, 1.5, 1.4], segments: 12, material: "Leaves" },
      ],
      [
        "cone",
        "Upper branches",
        { position: [0, 2.3, 0], scale: [1, 1.3, 1], segments: 12, material: "Leaves" },
      ],
    ],
  },
  {
    id: "table",
    name: "Table",
    parts: [
      ["box", "Table top", { position: [0, 0.74, 0], scale: [1.6, 0.05, 0.8], material: "Wood" }],
      ...(
        [
          [-0.72, -0.32],
          [0.72, -0.32],
          [-0.72, 0.32],
          [0.72, 0.32],
        ] as const
      ).map(([x, z], index): Part => [
        "box",
        `Leg ${index + 1}`,
        { position: [x, 0.36, z], scale: [0.06, 0.72, 0.06], material: "Steel" },
      ]),
    ],
  },
  {
    id: "car",
    name: "Car",
    parts: [
      ["box", "Body", { position: [0, 0.42, 0], scale: [2, 0.42, 0.9], material: "Paint" }],
      ["box", "Cabin", { position: [-0.1, 0.78, 0], scale: [1.1, 0.36, 0.8], material: "Glass" }],
      ...(
        [
          [-0.62, 0.42],
          [0.62, 0.42],
          [-0.62, -0.42],
          [0.62, -0.42],
        ] as const
      ).map(([x, z], index): Part => [
        "cylinder",
        `Wheel ${index + 1}`,
        {
          position: [x, 0.21, z],
          rotation: [90, 0, 0],
          scale: [0.42, 0.14, 0.42],
          segments: 16,
          material: "Rubber",
        },
      ]),
    ],
  },
  {
    id: "barrel",
    name: "Barrel",
    parts: [
      [
        "cylinder",
        "Drum",
        { position: [0, 0.45, 0], scale: [0.6, 0.9, 0.6], segments: 24, material: "Paint" },
      ],
      [
        "torus",
        "Upper ring",
        { position: [0, 0.65, 0], scale: [0.49, 0.3, 0.49], segments: 24, material: "Steel" },
      ],
      [
        "torus",
        "Lower ring",
        { position: [0, 0.25, 0], scale: [0.49, 0.3, 0.49], segments: 24, material: "Steel" },
      ],
    ],
  },
  {
    id: "steps",
    name: "Steps",
    parts: Array.from({ length: 6 }, (_, index): Part => [
      "box",
      `Step ${index + 1}`,
      { position: [0, 0.09 + index * 0.18, index * 0.28], scale: [1.2, 0.18, 0.28], material: "Concrete" },
    ]),
  },
];

/** Colors for the material names above. */
export const prefabMaterials: Record<
  string,
  { color: string; roughness: number; metalness: number; emission?: number }
> = {
  Steel: { color: "#8d9299", roughness: 0.35, metalness: 0.9 },
  "Light panel": { color: "#ffe2a8", roughness: 0.4, metalness: 0, emission: 1 },
  Wood: { color: "#8a5a34", roughness: 0.75, metalness: 0 },
  Leaves: { color: "#3f7d4a", roughness: 0.9, metalness: 0 },
  Paint: { color: "#c2452d", roughness: 0.3, metalness: 0.1 },
  Glass: { color: "#26323d", roughness: 0.08, metalness: 0.4 },
  Rubber: { color: "#222226", roughness: 0.9, metalness: 0 },
  Concrete: { color: "#a3a19b", roughness: 0.9, metalness: 0 },
};

export function buildPrefab(
  prefab: Prefab,
  materialId: (name: string) => string,
  values: Partial<SceneObject> = {},
): SceneObject[] {
  const group = createObject("group", { name: prefab.name, ...values });
  return [
    group,
    ...prefab.parts.map(([kind, name, part]) =>
      createObject(kind, { ...part, name, parent: group.id, material: materialId(part.material!) }),
    ),
  ];
}
