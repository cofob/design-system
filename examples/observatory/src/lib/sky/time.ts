import { RAD, turn, type Equatorial, type Horizontal } from "./angles";
import { place } from "./place";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Days since 1 January 2000, 12:00 UT. */
export const getDays = (time: number) => time / DAY - 10_957.5;

/** Local sidereal time in degrees. */
export const getSiderealTime = (time: number) =>
  turn(280.46061837 + 360.98564736629 * getDays(time) + place.longitude);

/** Position in the sky of the observatory, without refraction. */
export function toHorizontal({ ra, dec }: Equatorial, siderealTime: number): Horizontal {
  const hourAngle = (siderealTime - ra) * RAD;
  const [d, l] = [dec * RAD, place.latitude * RAD];
  const altitude = Math.asin(Math.sin(d) * Math.sin(l) + Math.cos(d) * Math.cos(l) * Math.cos(hourAngle));
  const azimuth = Math.atan2(
    -Math.cos(d) * Math.sin(hourAngle),
    Math.sin(d) * Math.cos(l) - Math.cos(d) * Math.sin(l) * Math.cos(hourAngle),
  );
  return { azimuth: turn(azimuth / RAD), altitude: altitude / RAD };
}

const localParts = new Intl.DateTimeFormat("sv-SE", {
  timeZone: place.timeZone,
  dateStyle: "short",
  timeStyle: "medium",
});

/** The clock of the observatory as if it were UT. */
const toLocal = (time: number) => Date.parse(`${localParts.format(time).replace(" ", "T")}Z`);

/** ISO date at the observatory. */
export const getDate = (time: number) => new Date(toLocal(time)).toISOString().slice(0, 10);

/** Time of an ISO date and a clock time such as `19:30` at the observatory. */
export function fromLocal(date: string, clock: string) {
  const guess = Date.parse(`${date}T${clock}:00Z`);
  return guess - (toLocal(guess) - guess);
}

/** A night goes from noon to noon and has the date of its first half. */
export const getNightDate = (time: number) => getDate(time - 12 * HOUR);

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

const createFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: place.timeZone });

const formats = {
  clock: createFormat({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  day: createFormat({ weekday: "long", day: "numeric", month: "long" }),
  shortDay: createFormat({ weekday: "short", day: "numeric", month: "short" }),
  date: createFormat({ day: "numeric", month: "long", year: "numeric" }),
  month: createFormat({ month: "long", year: "numeric" }),
};

export const formatClock = (time: number) => formats.clock.format(time);

/** Formats an ISO date. */
export const formatDate = (date: string, format: Exclude<keyof typeof formats, "clock"> = "day") =>
  formats[format].format(Date.parse(`${date}T12:00:00Z`));
