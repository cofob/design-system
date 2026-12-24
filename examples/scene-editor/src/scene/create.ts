import { createId, kindLabels } from "./tree";
import { isLight, isMesh, type Material, type ObjectKind, type SceneObject } from "./types";

export const DEFAULT_SEGMENTS = 32;

export function createObject(kind: ObjectKind, values: Partial<SceneObject> = {}): SceneObject {
  return {
    id: createId(),
    name: kindLabels[kind],
    kind,
    parent: null,
    visible: true,
    locked: false,
    position: [0, 0, 0],
    rotation: kind === "directional" ? [-50, 30, 0] : [0, 0, 0],
    scale: [1, 1, 1],
    ...(isMesh(kind) && { material: "default" }),
    ...(isMesh(kind) && kind !== "box" && kind !== "plane" && { segments: DEFAULT_SEGMENTS }),
    ...(isLight(kind) && {
      light: { color: "#ffffff", intensity: kind === "point" ? 8 : 2.5, range: 10 },
    }),
    ...values,
  };
}

export const createMaterial = (name: string, color: string, values: Partial<Material> = {}): Material => ({
  id: createId(),
  name,
  color,
  roughness: 0.6,
  metalness: 0,
  emission: 0,
  ...values,
});

export const defaultMaterial: Material = {
  id: "default",
  name: "Default",
  color: "#b8b8bd",
  roughness: 0.6,
  metalness: 0,
  emission: 0,
};
