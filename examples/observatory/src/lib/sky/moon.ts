import { fromEcliptic, getSeparation, RAD, turn, type Equatorial } from "./angles";
import { place } from "./place";
import { getObliquity, getSun } from "./sun";
import { getDays, getSiderealTime } from "./time";

export interface Moon extends Equatorial {
  /** 0 is new, 0.25 is the first quarter, 0.5 is full. */
  phase: number;
  /** Lit part of the disc, from 0 to 1. */
  illumination: number;
  /** Kilometers from the observatory. */
  distance: number;
}

/** Size, then multiples of the elongation D, the anomaly of the Sun M, the anomaly of the Moon M', and F. */
type Term = [size: number, d: number, m: number, n: number, f: number];

const longitudeTerms: Term[] = [
  [6.288774, 0, 0, 1, 0],
  [1.274027, 2, 0, -1, 0],
  [0.658314, 2, 0, 0, 0],
  [0.213618, 0, 0, 2, 0],
  [-0.185116, 0, 1, 0, 0],
  [-0.114332, 0, 0, 0, 2],
  [0.058793, 2, 0, -2, 0],
  [0.057066, 2, -1, -1, 0],
  [0.053322, 2, 0, 1, 0],
  [0.045758, 2, -1, 0, 0],
  [-0.040923, 0, 1, -1, 0],
  [-0.03472, 1, 0, 0, 0],
  [-0.030383, 0, 1, 1, 0],
];
const latitudeTerms: Term[] = [
  [5.128122, 0, 0, 0, 1],
  [0.280602, 0, 0, 1, 1],
  [0.277693, 0, 0, 1, -1],
  [0.173237, 2, 0, 0, -1],
  [0.055413, 2, 0, -1, 1],
  [0.046271, 2, 0, -1, -1],
  [0.032573, 2, 0, 0, 1],
];
const distanceTerms: Term[] = [
  [-20905.355, 0, 0, 1, 0],
  [-3699.111, 2, 0, -1, 0],
  [-2955.968, 2, 0, 0, 0],
  [-569.925, 0, 0, 2, 0],
];

/** The largest terms of the series in "Astronomical Algorithms" by Jean Meeus. The error is about 0.1 degrees. */
export function getMoonFromCenter(time: number) {
  const days = getDays(time);
  const centuries = days / 36525;
  const d = 297.8501921 + 445267.1114034 * centuries;
  const m = 357.5291092 + 35999.0502909 * centuries;
  const n = 134.9633964 + 477198.8675055 * centuries;
  const f = 93.272095 + 483202.0175233 * centuries;
  const sum = (terms: Term[], wave: (angle: number) => number) =>
    terms.reduce(
      (total, [size, a, b, c, e]) => total + size * wave((a * d + b * m + c * n + e * f) * RAD),
      0,
    );
  const longitude = turn(218.3164477 + 481267.88123421 * centuries + sum(longitudeTerms, Math.sin));
  const latitude = sum(latitudeTerms, Math.sin);
  return {
    ...fromEcliptic(longitude, latitude, getObliquity(days)),
    longitude,
    latitude,
    distance: 385000.56 + sum(distanceTerms, Math.cos),
  };
}

/** The Moon as the observatory sees it. This is up to one degree away from the position for the center of the Earth. */
export function getMoon(time: number): Moon {
  const center = getMoonFromCenter(time);
  const sun = getSun(time);
  return {
    ...moveToSurface(center, center.distance, time),
    phase: turn(center.longitude - sun.longitude) / 360,
    illumination: (1 - Math.cos(getSeparation(center, sun) * RAD)) / 2,
  };
}

function moveToSurface({ ra, dec }: Equatorial, distance: number, time: number) {
  const earthRadius = 6371;
  const sidereal = getSiderealTime(time) * RAD;
  const latitude = place.latitude * RAD;
  const x =
    distance * Math.cos(dec * RAD) * Math.cos(ra * RAD) -
    earthRadius * Math.cos(latitude) * Math.cos(sidereal);
  const y =
    distance * Math.cos(dec * RAD) * Math.sin(ra * RAD) -
    earthRadius * Math.cos(latitude) * Math.sin(sidereal);
  const z = distance * Math.sin(dec * RAD) - earthRadius * Math.sin(latitude);
  const length = Math.hypot(x, y, z);
  return { ra: turn(Math.atan2(y, x) / RAD), dec: Math.asin(z / length) / RAD, distance: length };
}

const phaseNames = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
];

export function getPhaseName(phase: number) {
  // The four main phases have a name for about two days.
  const quarter = Math.round(phase * 4);
  const main = Math.abs(phase * 4 - quarter) < 0.14;
  return phaseNames[main ? (quarter % 4) * 2 : Math.floor(phase * 4) * 2 + 1];
}
