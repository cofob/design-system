import { withKeys } from "./animation";
import type { Easing, Keyframe, Scene, Track } from "./types";

/** Keys of several tracks on one frame, such as one symbol in the row of an object. */
export interface KeyGroup {
  tracks: readonly Pick<Track, "object" | "channel">[];
  frame: number;
}

const changeKeys = (
  scene: Scene,
  { tracks }: KeyGroup,
  change: (keys: readonly Keyframe[]) => readonly Keyframe[],
) => tracks.reduce((next, { object, channel }) => withKeys(next, object, channel, change), scene);

/** Moves keys to another frame. Keys that are there already are replaced. */
export function moveKeys(scene: Scene, group: KeyGroup, to: number, value?: number): Scene {
  const target = Math.min(scene.length, Math.max(0, Math.round(to)));
  return changeKeys(scene, group, (keys) => {
    const moved = keys.find(({ frame }) => frame === group.frame);
    if (!moved) return keys;
    return [
      ...keys.filter(({ frame }) => frame !== group.frame && frame !== target),
      { ...moved, frame: target, value: value ?? moved.value },
    ].sort((a, b) => a.frame - b.frame);
  });
}

export const removeKeys = (scene: Scene, group: KeyGroup): Scene =>
  changeKeys(scene, group, (keys) => keys.filter(({ frame }) => frame !== group.frame));

export const setEasing = (scene: Scene, group: KeyGroup, easing: Easing): Scene =>
  changeKeys(scene, group, (keys) =>
    keys.map((key) => (key.frame === group.frame ? { ...key, easing } : key)),
  );

/** Distance between two labels of a scale with about `count` labels: 1, 2, or 5 times a power of ten. */
export function niceStep(range: number, count: number): number {
  const raw = range / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((factor) => factor * power).find((step) => step >= raw) ?? raw;
}
