import type { Horizontal } from "./angles";
import { skyObjects, type SkyObject } from "./objects";
import type { Night } from "./sun";
import { getSiderealTime, MINUTE, toHorizontal } from "./time";

const STEP = 10 * MINUTE;
/** Lower objects are behind the hills. */
const LOWEST = 8;

export const getHorizontal = (object: SkyObject, time: number): Horizontal =>
  toHorizontal(object.getPosition(time), getSiderealTime(time));

export interface Visibility extends Horizontal {
  object: SkyObject;
  magnitude: number;
  /** Time at which the object is highest in the dark hours. */
  best: number;
}

function getVisibility(object: SkyObject, { dark }: Night): Visibility {
  let best = dark.start;
  let highest = getHorizontal(object, best);
  for (let time = dark.start + STEP; time <= dark.end; time += STEP) {
    const position = getHorizontal(object, time);
    if (position.altitude > highest.altitude) [best, highest] = [time, position];
  }
  return { object, best, ...highest, magnitude: object.getMagnitude(best) };
}

/** Everything that is worth a look in the dark hours of a night. */
export const getVisibleObjects = (night: Night) =>
  skyObjects
    .filter((object) => object.group !== "stars" || object.getMagnitude(night.start) < 1.4)
    .map((object) => getVisibility(object, night))
    .filter(({ altitude }) => altitude > LOWEST);
