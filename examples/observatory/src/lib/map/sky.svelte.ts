import { createContext } from "svelte";
import { getNight, getEvening, getSunAltitude } from "../sky/sun";
import { getNightDate, HOUR, MINUTE } from "../sky/time";
import { getObject, type SkyObject } from "../sky/objects";
import { getHorizontal } from "../sky/visibility";
import { getSkyColors } from "./atmosphere";
import type { Camera } from "./projection";

const startCamera: Camera = { azimuth: 165, altitude: 30, field: 68 };

const limit = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Everything that the map shows. The table, the chart, and the nights use the same state. */
export class SkyState {
  /** The present time. It is undefined in the HTML file, because the build does not know the time of the visit. */
  now = $state<number>();
  time = $state(0);
  camera = $state.raw(startCamera);
  layers = $state<readonly string[]>(["lines", "names"]);
  red = $state(false);
  playing = $state(false);
  selectedId = $state<string>();

  readonly date = $derived(this.now ? getNightDate(this.time) : "");
  readonly night = $derived(this.date ? getNight(this.date) : undefined);
  readonly selected = $derived(this.selectedId ? getObject(this.selectedId) : undefined);
  readonly selectedPosition = $derived(this.selected && getHorizontal(this.selected, this.time));

  start() {
    this.now = Date.now();
    this.time = getEvening(this.now);
  }

  setTime(time: number) {
    this.time = time;
  }

  /** Shows the same clock time in another night. */
  setDate(date: string) {
    if (!this.night) return;
    const next = getNight(date);
    this.time = limit(next.start + (this.time - this.night.start), next.start, next.end - MINUTE);
  }

  setCamera(camera: Camera) {
    this.camera = {
      azimuth: camera.azimuth,
      altitude: limit(camera.altitude, 4, 66),
      field: limit(camera.field, 18, 90),
    };
  }

  resetCamera() {
    this.setCamera(startCamera);
  }

  select(object: SkyObject | undefined) {
    this.selectedId = object?.id;
  }

  /** Selects an object and turns the map to it. */
  show(object: SkyObject, time = this.time) {
    this.playing = false;
    this.time = time;
    this.select(object);
    const { azimuth, altitude } = getHorizontal(object, time);
    // The shorter way to the direction.
    const way = ((azimuth - this.camera.azimuth + 540) % 360) - 180;
    this.setCamera({
      ...this.camera,
      azimuth: this.camera.azimuth + way,
      altitude: Math.max(22, altitude - 4),
    });
  }
}

export const [getSky, setSky] = createContext<SkyState>();

/** Colors of the night from noon to noon, for the bar at the time slider. */
export function getNightGradient(start: number) {
  const stops = Array.from({ length: 49 }, (_, index) => {
    const { top, horizon } = getSkyColors(getSunAltitude(start + index * (HOUR / 2)));
    const color = top.map((value, channel) => Math.round((value + horizon[channel]) / 2));
    return `rgb(${color.join(" ")})`;
  });
  return `linear-gradient(to right, ${stops.join(", ")})`;
}
