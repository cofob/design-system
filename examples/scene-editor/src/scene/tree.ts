import { placeObjects } from "./animation";
import { decompose, invert, multiply } from "./math";
import type { ObjectKind, Scene, SceneObject } from "./types";

const childMaps = new WeakMap<Scene["objects"], Map<string | null, SceneObject[]>>();

export function childrenOf(scene: Scene, parent: string | null): readonly SceneObject[] {
  let map = childMaps.get(scene.objects);
  if (!map) {
    map = new Map();
    for (const object of scene.objects) {
      const siblings = map.get(object.parent);
      if (siblings) siblings.push(object);
      else map.set(object.parent, [object]);
    }
    childMaps.set(scene.objects, map);
  }
  return map.get(parent) ?? [];
}

export const findObject = (scene: Scene, id: string | undefined) =>
  scene.objects.find((object) => object.id === id);

/** IDs of the parent, its parent, and so on. */
export function ancestors(scene: Scene, id: string | undefined): string[] {
  const result: string[] = [];
  let parent = findObject(scene, id)?.parent;
  while (parent) {
    result.push(parent);
    parent = findObject(scene, parent)?.parent;
  }
  return result;
}

/** The objects and everything inside them, each one time, parents first. */
export function withDescendants(scene: Scene, ids: readonly string[]): SceneObject[] {
  const result = new Map<string, SceneObject>();
  const visit = (object: SceneObject) => {
    result.set(object.id, object);
    childrenOf(scene, object.id).forEach(visit);
  };
  for (const object of scene.objects) if (ids.includes(object.id)) visit(object);
  return [...result.values()];
}

/** Leaves out objects that have a selected parent, because they move with it. */
export function topLevel(scene: Scene, ids: readonly string[]): SceneObject[] {
  const selected = new Set(ids);
  return scene.objects.filter((object) => {
    if (!selected.has(object.id)) return false;
    for (let parent = findObject(scene, object.parent ?? undefined); parent;) {
      if (selected.has(parent.id)) return false;
      parent = findObject(scene, parent.parent ?? undefined);
    }
    return true;
  });
}

export function isLocked(scene: Scene, object: SceneObject): boolean {
  if (object.locked) return true;
  const parent = findObject(scene, object.parent ?? undefined);
  return parent ? isLocked(scene, parent) : false;
}

let counter = 0;
export const createId = () => `${Date.now().toString(36)}${(counter++).toString(36)}`;

export function uniqueName(scene: Scene, name: string): string {
  const names = new Set(scene.objects.map((object) => object.name));
  if (!names.has(name)) return name;
  const stem = name.replace(/ \d+$/, "");
  let number = 2;
  while (names.has(`${stem} ${number}`)) number += 1;
  return `${stem} ${number}`;
}

/**
 * Moves objects into a parent, before the sibling `before` or to the end. They keep their place in the world.
 * Returns the same scene if the move is not possible, for example into an own child.
 */
export function moveObjects(
  scene: Scene,
  ids: readonly string[],
  parent: string | null,
  before: string | null,
  frame: number,
): Scene {
  const moving = topLevel(scene, ids);
  const inside = new Set(
    withDescendants(
      scene,
      moving.map(({ id }) => id),
    ).map(({ id }) => id),
  );
  if (moving.length === 0 || (parent && inside.has(parent)) || (before && inside.has(before))) return scene;
  const placed = placeObjects(scene, frame);
  const parentWorld = parent ? placed.get(parent)!.world : undefined;
  const changed = moving.map((object) => {
    if (object.parent === parent) return object;
    const world = placed.get(object.id)!.world;
    return { ...object, parent, ...decompose(parentWorld ? multiply(invert(parentWorld), world) : world) };
  });
  const rest = scene.objects.filter((object) => !moving.includes(object));
  const index = before ? rest.findIndex(({ id }) => id === before) : rest.length;
  return { ...scene, objects: [...rest.slice(0, index), ...changed, ...rest.slice(index)] };
}

export const kindLabels: Record<ObjectKind, string> = {
  box: "Box",
  sphere: "Sphere",
  cylinder: "Cylinder",
  cone: "Cone",
  torus: "Torus",
  plane: "Plane",
  directional: "Directional light",
  point: "Point light",
  group: "Group",
};
