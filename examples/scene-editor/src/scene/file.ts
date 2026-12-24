import {
  channels,
  easings,
  isLight,
  isMesh,
  lightKinds,
  meshKinds,
  type Material,
  type Scene,
  type SceneObject,
  type Track,
  type Vec3,
} from "./types";

const FORMAT = "scene-editor/1";

/** Vectors stay on one line, so that a person can read the file. */
export const serializeScene = (scene: Scene): string =>
  JSON.stringify({ format: FORMAT, ...scene }, null, 2).replace(
    /\[\s+(-?[\d.e-]+),\s+(-?[\d.e-]+),\s+(-?[\d.e-]+)\s+\]/g,
    "[$1, $2, $3]",
  );

class SceneError extends Error {}

function fail(path: string, expected: string): never {
  throw new SceneError(`${path}: expected ${expected}`);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail(path, "an object");
  return value as Record<string, unknown>;
}

function list<Value>(value: unknown, path: string, read: (entry: unknown, path: string) => Value): Value[] {
  if (!Array.isArray(value)) fail(path, "a list");
  return value.map((entry, index) => read(entry, `${path}[${index}]`));
}

function text(value: unknown, path: string): string {
  return typeof value === "string" && value !== "" ? value : fail(path, "a text");
}

function number(value: unknown, path: string, min = -Infinity, max = Infinity): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max)
    fail(
      path,
      min === -Infinity ? "a number" : `a number from ${min} to ${max === Infinity ? "any value" : max}`,
    );
  return value;
}

function oneOf<Value extends string>(value: unknown, path: string, allowed: readonly Value[]): Value {
  return allowed.includes(value as Value) ? (value as Value) : fail(path, allowed.join(", "));
}

const color = (value: unknown, path: string): string =>
  typeof value === "string" && /^#[\da-f]{6}$/i.test(value) ? value : fail(path, "a color such as #a1b2c3");

function vector(value: unknown, path: string): Vec3 {
  const parts = list(value, path, (part, partPath) => number(part, partPath));
  return parts.length === 3 ? (parts as unknown as Vec3) : fail(path, "three numbers");
}

function readObject(value: unknown, path: string): SceneObject {
  const source = record(value, path);
  const kind = oneOf(source.kind, `${path}.kind`, [...meshKinds, ...lightKinds, "group"] as const);
  const light = isLight(kind) ? record(source.light, `${path}.light`) : undefined;
  return {
    id: text(source.id, `${path}.id`),
    name: text(source.name, `${path}.name`),
    kind,
    parent:
      source.parent === null || source.parent === undefined ? null : text(source.parent, `${path}.parent`),
    visible: source.visible !== false,
    locked: source.locked === true,
    position: vector(source.position, `${path}.position`),
    rotation: vector(source.rotation, `${path}.rotation`),
    scale: vector(source.scale, `${path}.scale`),
    ...(isMesh(kind) && { material: text(source.material, `${path}.material`) }),
    ...(source.segments !== undefined && { segments: number(source.segments, `${path}.segments`, 3, 128) }),
    ...(light && {
      light: {
        color: color(light.color, `${path}.light.color`),
        intensity: number(light.intensity, `${path}.light.intensity`, 0, 1000),
        range: number(light.range, `${path}.light.range`, 0, 1000),
      },
    }),
  };
}

function readMaterial(value: unknown, path: string): Material {
  const source = record(value, path);
  return {
    id: text(source.id, `${path}.id`),
    name: text(source.name, `${path}.name`),
    color: color(source.color, `${path}.color`),
    roughness: number(source.roughness, `${path}.roughness`, 0, 1),
    metalness: number(source.metalness, `${path}.metalness`, 0, 1),
    emission: number(source.emission, `${path}.emission`, 0, 1),
  };
}

function readTrack(value: unknown, path: string): Track {
  const source = record(value, path);
  return {
    object: text(source.object, `${path}.object`),
    channel: oneOf(source.channel, `${path}.channel`, channels),
    keys: list(source.keys, `${path}.keys`, (entry, keyPath) => {
      const key = record(entry, keyPath);
      return {
        frame: number(key.frame, `${keyPath}.frame`, 0),
        value: number(key.value, `${keyPath}.value`),
        easing: oneOf(key.easing, `${keyPath}.easing`, easings),
      };
    }).sort((a, b) => a.frame - b.frame),
  };
}

/** Checks a file from a person. The error names the first wrong value. */
export function parseScene(source: string): { scene: Scene } | { error: string } {
  let json: unknown;
  try {
    json = JSON.parse(source);
  } catch (error) {
    return { error: `The file is not JSON. ${(error as Error).message}` };
  }
  try {
    const file = record(json, "file");
    const ambient = record(file.ambient, "ambient");
    const scene: Scene = {
      name: text(file.name, "name"),
      objects: list(file.objects, "objects", readObject),
      materials: list(file.materials, "materials", readMaterial),
      tracks: list(file.tracks ?? [], "tracks", readTrack).filter(({ keys }) => keys.length > 0),
      ambient: {
        color: color(ambient.color, "ambient.color"),
        intensity: number(ambient.intensity, "ambient.intensity", 0, 10),
      },
      fps: number(file.fps, "fps", 1, 120),
      length: number(file.length, "length", 1, 2000),
    };
    checkReferences(scene);
    return { scene };
  } catch (error) {
    if (error instanceof SceneError) return { error: error.message };
    throw error;
  }
}

function checkReferences({ objects, materials, tracks }: Scene) {
  if (materials.length === 0) fail("materials", "at least one material");
  const materialIds = new Set(materials.map(({ id }) => id));
  const byId = new Map(objects.map((object) => [object.id, object]));
  if (byId.size !== objects.length) fail("objects", "a different id for each object");
  objects.forEach((object, index) => {
    const path = `objects[${index}]`;
    if (object.material && !materialIds.has(object.material))
      fail(`${path}.material`, "the id of a material");
    const seen = new Set([object.id]);
    for (let parent = object.parent; parent; parent = byId.get(parent)!.parent) {
      if (!byId.has(parent)) fail(`${path}.parent`, "the id of an object");
      if (seen.has(parent)) fail(`${path}.parent`, "a parent that is not inside the object");
      seen.add(parent);
    }
  });
  tracks.forEach((track, index) => {
    if (!byId.has(track.object)) fail(`tracks[${index}].object`, "the id of an object");
  });
}
