import { fromEcliptic, RAD, turn, type Equatorial } from "./angles";
import { getDays, getNightDate, getSiderealTime, fromLocal, HOUR, MINUTE, toHorizontal } from "./time";

export const getObliquity = (days: number) => 23.439291 - 0.0000003563 * days;

/** Low-precision formula of the Astronomical Almanac. The error is 0.01 degrees. */
export function getSun(time: number): Equatorial & { longitude: number } {
  const days = getDays(time);
  const anomaly = (357.528 + 0.9856003 * days) * RAD;
  const longitude = turn(
    280.46 + 0.9856474 * days + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly),
  );
  return { ...fromEcliptic(longitude, 0, getObliquity(days)), longitude };
}

export const getSunAltitude = (time: number) => toHorizontal(getSun(time), getSiderealTime(time)).altitude;

export interface Night {
  date: string;
  /** Noon before and noon after the night. */
  start: number;
  end: number;
  sunset: number;
  sunrise: number;
  /** The Sun is more than 12 degrees below the horizon, or at its lowest point in June. */
  dark: { start: number; end: number };
}

const nights = new Map<string, Night>();

export function getNight(date: string): Night {
  const known = nights.get(date);
  if (known) return known;
  const start = fromLocal(date, "12:00");
  const end = start + 24 * HOUR;
  // The Sun is at its lowest point about 12.4 hours after noon.
  const middle = start + 12.4 * HOUR;
  const night: Night = {
    date,
    start,
    end,
    sunset: findAltitude(-0.83, start, middle),
    sunrise: findAltitude(-0.83, end, middle),
    dark: { start: findAltitude(-12, start, middle), end: findAltitude(-12, end, middle) },
  };
  nights.set(date, night);
  return night;
}

/** Time at which the Sun is at the altitude, between a time of day and the middle of the night. */
function findAltitude(altitude: number, day: number, night: number) {
  while (Math.abs(night - day) > MINUTE / 2) {
    const middle = (day + night) / 2;
    if (getSunAltitude(middle) > altitude) day = middle;
    else night = middle;
  }
  return Math.round(night / MINUTE) * MINUTE;
}

/** The present time if it is dark, or the start of the next dark hours. */
export function getEvening(now: number) {
  const { dark } = getNight(getNightDate(now));
  return Math.min(dark.end, Math.max(dark.start, now));
}
