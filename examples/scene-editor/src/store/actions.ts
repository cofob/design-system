import { findTrack, placeObjects, valueAt, withKey } from "../scene/animation";
import { createMaterial, createObject } from "../scene/create";
import { add, compose, decompose, invert, multiply, scaleBy, tidyVector, translationOf } from "../scene/math";
import { buildPrefab, prefabMaterials, type Prefab } from "../scene/prefabs";
import {
  childrenOf,
  createId,
  findObject,
  kindLabels,
  moveObjects,
  topLevel,
  uniqueName,
  withDescendants,
} from "../scene/tree";
import {
  axes,
  properties,
  type Material,
  type ObjectKind,
  type Property,
  type Scene,
  type SceneObject,
  type Vec3,
} from "../scene/types";
import { edit, getState, setState } from "./store";

const countLabel = (objects: readonly SceneObject[]) =>
  objects.length === 1 ? objects[0]!.name : `${objects.length} objects`;

const selected = () => {
  const { scene, selection } = getState();
  return scene.objects.filter(({ id }) => selection.includes(id));
};

export function select(ids: readonly string[], mode: "replace" | "toggle" | "add" = "replace"): void {
  const { scene, selection } = getState();
  const next =
    mode === "replace"
      ? ids
      : mode === "add"
        ? [...selection.filter((id) => !ids.includes(id)), ...ids]
        : [...selection.filter((id) => !ids.includes(id)), ...ids.filter((id) => !selection.includes(id))];
  const material = findObject(scene, next.at(-1))?.material;
  setState({ selection: next, ...(material && { material }) });
}

export function patchObjects(
  label: string,
  ids: readonly string[],
  change: (object: SceneObject) => Partial<SceneObject>,
  mergeKey?: string,
): void {
  edit(
    label,
    (scene) => ({
      ...scene,
      objects: scene.objects.map((object) =>
        ids.includes(object.id) ? { ...object, ...change(object) } : object,
      ),
    }),
    mergeKey,
  );
}

/** Animated values become keys at the current frame. Automatic keys do the same for all changed values. */
export function withTransform(
  scene: Scene,
  id: string,
  property: Property,
  value: Vec3,
  { frame, autoKey }: { frame: number; autoKey: boolean },
): Scene {
  const object = findObject(scene, id)!;
  const current = valueAt(scene, object, property, frame);
  let result = scene;
  const base = [...object[property]] as [number, number, number];
  axes.forEach((axis, index) => {
    if (current[index] === value[index]) return;
    const channel = `${property}.${axis}` as const;
    const track = findTrack(scene, id, channel);
    if (!track && !autoKey) {
      base[index] = value[index]!;
      return;
    }
    const easing = track?.keys.findLast((key) => key.frame <= frame)?.easing ?? "smooth";
    result = withKey(result, id, channel, { frame: Math.round(frame), value: value[index]!, easing });
  });
  if (base.every((part, index) => part === object[property][index])) return result;
  return {
    ...result,
    objects: result.objects.map((entry) => (entry.id === id ? { ...entry, [property]: base } : entry)),
  };
}

export function setTransform(
  ids: readonly string[],
  property: Property,
  axis: number,
  value: number,
  mergeKey?: string,
) {
  const { frame, autoKey, scene } = getState();
  const objects = scene.objects.filter(({ id }) => ids.includes(id));
  edit(
    `Change ${property} of ${countLabel(objects)}`,
    (current) =>
      objects.reduce((next, object) => {
        const vector = [...valueAt(next, object, property, frame)] as [number, number, number];
        vector[axis] = value;
        return withTransform(next, object.id, property, vector, { frame, autoKey });
      }, current),
    mergeKey,
  );
}

/** Adds the same value to all selected objects, in world axes for the position. */
export function nudge(offset: Vec3, mergeKey?: string): void {
  const { frame, autoKey, scene, selection } = getState();
  const objects = topLevel(scene, selection).filter(({ locked }) => !locked);
  edit(
    `Move ${countLabel(objects)}`,
    (current) =>
      objects.reduce((next, object) => {
        const placed = placeObjects(current, frame);
        const world = placed.get(object.id)!.world.slice();
        world.set(add(translationOf(world), offset), 12);
        const parent = object.parent ? placed.get(object.parent)!.world : undefined;
        const { position } = decompose(parent ? multiply(invert(parent), world) : world);
        return withTransform(next, object.id, "position", position, { frame, autoKey });
      }, current),
    mergeKey,
  );
}

const append = (label: string, objects: readonly SceneObject[], ids: readonly string[]) => {
  edit(label, (scene) => ({ ...scene, objects: [...scene.objects, ...objects] }));
  select(ids);
};

export function addObject(kind: ObjectKind, position?: Vec3, name?: string): string {
  const { scene, material } = getState();
  const raised =
    kind === "plane" || kind === "group" ? 0 : kind === "directional" ? 4 : kind === "point" ? 2 : 0.5;
  const object = createObject(kind, {
    name: uniqueName(scene, name ?? kindLabels[kind]),
    position: position ?? [0, raised, 0],
  });
  append(`Add ${object.name}`, [object.material ? { ...object, material } : object], [object.id]);
  return object.id;
}

export function addPrefab(prefab: Prefab, position: Vec3 = [0, 0, 0]): void {
  const { scene } = getState();
  const created: Material[] = [];
  const materialId = (name: string) => {
    const known = [...scene.materials, ...created].find((entry) => entry.name === name);
    if (known) return known.id;
    const { color, ...values } = prefabMaterials[name]!;
    created.push(createMaterial(name, color, values));
    return created.at(-1)!.id;
  };
  const objects = buildPrefab(prefab, materialId, { name: uniqueName(scene, prefab.name), position });
  edit(`Add ${objects[0]!.name}`, (current) => ({
    ...current,
    materials: [...current.materials, ...created],
    objects: [...current.objects, ...objects],
  }));
  select([objects[0]!.id]);
}

export function removeObjects(ids: readonly string[] = getState().selection): number {
  const { scene } = getState();
  const removed = withDescendants(scene, ids).filter(({ locked }) => !locked);
  const removedIds = new Set(removed.map(({ id }) => id));
  if (removed.length === 0) return 0;
  edit(`Delete ${countLabel(removed)}`, (current) => ({
    ...current,
    // A locked object inside a deleted group moves up.
    objects: current.objects
      .filter(({ id }) => !removedIds.has(id))
      .map((object) =>
        object.parent && removedIds.has(object.parent) ? { ...object, parent: null } : object,
      ),
    tracks: current.tracks.filter((track) => !removedIds.has(track.object)),
  }));
  return removed.length;
}

function copyObjects(scene: Scene, source: Scene, ids: readonly string[]) {
  const originals = withDescendants(source, ids);
  const newIds = new Map(originals.map(({ id }) => [id, createId()]));
  const roots = topLevel(source, ids);
  const names: SceneObject[] = [];
  const objects = originals.map((object) => {
    const root = roots.includes(object);
    const name = root
      ? uniqueName({ ...scene, objects: [...scene.objects, ...names] }, object.name)
      : object.name;
    const parentExists = scene.objects.some(({ id }) => id === object.parent);
    const parent = newIds.get(object.parent ?? "") ?? (parentExists ? object.parent : null);
    const copy = { ...object, id: newIds.get(object.id)!, name, parent };
    names.push(copy);
    return copy;
  });
  const tracks = source.tracks.flatMap((track) => {
    const object = newIds.get(track.object);
    return object ? [{ ...track, object }] : [];
  });
  return { objects, tracks, roots: roots.map(({ id }) => newIds.get(id)!) };
}

export function duplicateSelection(): void {
  const { scene, selection } = getState();
  if (selection.length === 0) return;
  const { objects, tracks, roots } = copyObjects(scene, scene, selection);
  edit(`Duplicate ${countLabel(topLevel(scene, selection))}`, (current) => ({
    ...current,
    objects: [...current.objects, ...objects],
    tracks: [...current.tracks, ...tracks],
  }));
  select(roots);
}

let clipboard: { scene: Scene; ids: readonly string[] } | undefined;

export function copySelection(): number {
  const { scene, selection } = getState();
  if (selection.length > 0) clipboard = { scene, ids: selection };
  return selection.length;
}

export function paste(): void {
  if (!clipboard) return;
  const { scene } = getState();
  const { objects, tracks, roots } = copyObjects(scene, clipboard.scene, clipboard.ids);
  const fallback = scene.materials[0]!.id;
  edit(`Paste ${countLabel(objects.filter(({ id }) => roots.includes(id)))}`, (current) => ({
    ...current,
    objects: [
      ...current.objects,
      ...objects.map((object) =>
        object.material && !current.materials.some(({ id }) => id === object.material)
          ? { ...object, material: fallback }
          : object,
      ),
    ],
    tracks: [...current.tracks, ...tracks],
  }));
  select(roots);
}

export function groupSelection(): void {
  const { scene, selection, frame } = getState();
  const members = topLevel(scene, selection);
  if (members.length === 0) return;
  const placed = placeObjects(scene, frame);
  const center = tidyVector(
    scaleBy(
      members.reduce<Vec3>((sum, { id }) => add(sum, translationOf(placed.get(id)!.world)), [0, 0, 0]),
      1 / members.length,
    ),
  );
  const parents = new Set(members.map(({ parent }) => parent));
  const parent = parents.size === 1 ? members[0]!.parent : null;
  const world = compose(center, [0, 0, 0], [1, 1, 1]);
  const local = decompose(parent ? multiply(invert(placed.get(parent)!.world), world) : world);
  const group = createObject("group", { name: uniqueName(scene, "Group"), parent, ...local });
  edit(`Group ${countLabel(members)}`, (current) => {
    const index = current.objects.indexOf(members[0]!);
    const objects = [...current.objects.slice(0, index), group, ...current.objects.slice(index)];
    return moveObjects({ ...current, objects }, selection, group.id, null, frame);
  });
  select([group.id]);
}

export function ungroupSelection(): void {
  const { scene, frame } = getState();
  const groups = selected().filter(({ kind }) => kind === "group");
  if (groups.length === 0) return;
  const members = groups.flatMap(({ id }) => childrenOf(scene, id).map((child) => child.id));
  edit(`Ungroup ${countLabel(groups)}`, (current) => {
    const moved = groups.reduce(
      (next, group) =>
        moveObjects(
          next,
          childrenOf(next, group.id).map(({ id }) => id),
          group.parent,
          group.id,
          frame,
        ),
      current,
    );
    const ids = new Set(groups.map(({ id }) => id));
    return {
      ...moved,
      objects: moved.objects.filter(({ id }) => !ids.has(id)),
      tracks: moved.tracks.filter(({ object }) => !ids.has(object)),
    };
  });
  select(members);
}

export function setVisible(ids: readonly string[], visible: boolean): void {
  const objects = getState().scene.objects.filter(({ id }) => ids.includes(id));
  if (objects.length > 0)
    patchObjects(`${visible ? "Show" : "Hide"} ${countLabel(objects)}`, ids, () => ({ visible }));
}

export function setLocked(ids: readonly string[], locked: boolean): void {
  const objects = getState().scene.objects.filter(({ id }) => ids.includes(id));
  if (objects.length > 0)
    patchObjects(`${locked ? "Lock" : "Unlock"} ${countLabel(objects)}`, ids, () => ({ locked }));
}

export function patchMaterial(id: string, change: Partial<Material>, mergeKey?: string): void {
  const { name } = getState().scene.materials.find((material) => material.id === id)!;
  edit(
    `Change material ${change.name ?? name}`,
    (scene) => ({
      ...scene,
      materials: scene.materials.map((material) =>
        material.id === id ? { ...material, ...change } : material,
      ),
    }),
    mergeKey,
  );
}

export function addMaterial(source?: Material): void {
  const { scene } = getState();
  const names = new Set(scene.materials.map(({ name }) => name));
  const stem = source ? `${source.name} copy` : "Material";
  let name = stem;
  for (let number = 2; names.has(name); number += 1) name = `${stem} ${number}`;
  const material = { ...(source ?? createMaterial(name, "#6f8fb5")), id: createId(), name };
  edit(`Add material ${name}`, (current) => ({ ...current, materials: [...current.materials, material] }));
  setState({ material: material.id });
}

export function removeMaterial(id: string): void {
  const { scene } = getState();
  const [fallback] = scene.materials.filter((material) => material.id !== id);
  if (!fallback) return;
  const { name } = scene.materials.find((material) => material.id === id)!;
  edit(`Delete material ${name}`, (current) => ({
    ...current,
    materials: current.materials.filter((material) => material.id !== id),
    objects: current.objects.map((object) =>
      object.material === id ? { ...object, material: fallback.id } : object,
    ),
  }));
}

export function assignMaterial(id: string): void {
  const meshes = selected().filter(({ material }) => material !== undefined);
  if (meshes.length > 0)
    patchObjects(
      `Assign material to ${countLabel(meshes)}`,
      meshes.map((mesh) => mesh.id),
      () => ({ material: id }),
    );
}

export function insertKeys(only: readonly Property[] = properties): void {
  const { scene, selection, frame } = getState();
  const objects = scene.objects.filter(({ id }) => selection.includes(id));
  if (objects.length === 0) return;
  edit(`Insert keys at frame ${Math.round(frame)}`, (current) => {
    let next = current;
    for (const object of objects)
      for (const property of only)
        valueAt(current, object, property, frame).forEach((value, index) => {
          next = withKey(next, object.id, `${property}.${axes[index]!}`, {
            frame: Math.round(frame),
            value: Math.round(value * 1e4) / 1e4,
            easing: "smooth",
          });
        });
    return next;
  });
}

export function openScene(scene: Scene): void {
  edit(`Open ${scene.name}`, () => scene);
  setState({ selection: [], frame: 0, playing: false });
}

/** Moves the active object one step in the tree. */
export function reorder(direction: "up" | "down" | "in" | "out"): void {
  const { scene, selection, frame } = getState();
  const object = findObject(scene, selection.at(-1));
  if (!object) return;
  const siblings = childrenOf(scene, object.parent);
  const index = siblings.indexOf(object);
  const parent = findObject(scene, object.parent ?? undefined);
  const move = (target: string | null, before: string | null) =>
    edit(`Move ${object.name} in tree`, (current) =>
      moveObjects(current, [object.id], target, before, frame),
    );
  if (direction === "up" && index > 0) move(object.parent, siblings[index - 1]!.id);
  if (direction === "down" && index < siblings.length - 1)
    move(object.parent, siblings[index + 2]?.id ?? null);
  if (direction === "in" && index > 0) move(siblings[index - 1]!.id, null);
  if (direction === "out" && parent) {
    const uncles = childrenOf(scene, parent.parent);
    move(parent.parent, uncles[uncles.indexOf(parent) + 1]?.id ?? null);
  }
}
