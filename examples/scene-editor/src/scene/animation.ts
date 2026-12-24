import { compose, multiply, type Mat4 } from "./math";
import {
  axes,
  type Channel,
  type Keyframe,
  type Property,
  type Scene,
  type SceneObject,
  type Track,
  type Vec3,
} from "./types";

export function sample(keys: readonly Keyframe[], frame: number): number {
  const next = keys.findIndex((key) => key.frame > frame);
  if (next === 0) return keys[0]!.value;
  if (next === -1) return keys[keys.length - 1]!.value;
  const from = keys[next - 1]!;
  const to = keys[next]!;
  if (from.easing === "step") return from.value;
  const linear = (frame - from.frame) / (to.frame - from.frame);
  const progress = from.easing === "smooth" ? linear * linear * (3 - 2 * linear) : linear;
  return from.value + (to.value - from.value) * progress;
}

export const findTrack = (scene: Scene, object: string, channel: Channel): Track | undefined =>
  scene.tracks.find((track) => track.object === object && track.channel === channel);

/** Position, rotation, or scale of an object at a frame. */
export function valueAt(scene: Scene, object: SceneObject, property: Property, frame: number): Vec3 {
  return object[property].map((value, index) => {
    const track = findTrack(scene, object.id, `${property}.${axes[index]!}`);
    return track ? sample(track.keys, frame) : value;
  }) as unknown as Vec3;
}

export interface Placed {
  object: SceneObject;
  world: Mat4;
  /** False if the object or one of its parents is hidden. */
  visible: boolean;
}

let last: { scene: Scene; frame: number; placed: ReadonlyMap<string, Placed> } | undefined;

/** World matrices of all objects at a frame. The last result is kept, because many parts need it. */
export function placeObjects(scene: Scene, frame: number): ReadonlyMap<string, Placed> {
  if (last?.scene === scene && (last.frame === frame || scene.tracks.length === 0)) return last.placed;
  const animated = new Set(scene.tracks.map((track) => track.object));
  const byId = new Map(scene.objects.map((object) => [object.id, object]));
  const placed = new Map<string, Placed>();
  const place = (object: SceneObject): Placed => {
    const known = placed.get(object.id);
    if (known) return known;
    const [position, rotation, scale] = animated.has(object.id)
      ? (["position", "rotation", "scale"] as const).map((property) =>
          valueAt(scene, object, property, frame),
        )
      : [object.position, object.rotation, object.scale];
    const local = compose(position!, rotation!, scale!);
    const parent = object.parent ? place(byId.get(object.parent)!) : undefined;
    const result = {
      object,
      world: parent ? multiply(parent.world, local) : local,
      visible: object.visible && (parent?.visible ?? true),
    };
    placed.set(object.id, result);
    return result;
  };
  for (const object of scene.objects) place(object);
  last = { scene, frame, placed };
  return placed;
}

/** Sets a key, or replaces the key on the same frame. */
export function withKey(scene: Scene, object: string, channel: Channel, key: Keyframe): Scene {
  const track = findTrack(scene, object, channel);
  const keys = [...(track?.keys ?? []).filter(({ frame }) => frame !== key.frame), key].sort(
    (a, b) => a.frame - b.frame,
  );
  const changed = { object, channel, keys };
  return {
    ...scene,
    tracks: track
      ? scene.tracks.map((entry) => (entry === track ? changed : entry))
      : [...scene.tracks, changed],
  };
}

/** Changes the keys of a track. A track without keys is removed. */
export function withKeys(
  scene: Scene,
  object: string,
  channel: Channel,
  change: (keys: readonly Keyframe[]) => readonly Keyframe[],
): Scene {
  return {
    ...scene,
    tracks: scene.tracks.flatMap((track) => {
      if (track.object !== object || track.channel !== channel) return [track];
      const keys = change(track.keys);
      return keys.length > 0 ? [{ ...track, keys }] : [];
    }),
  };
}
