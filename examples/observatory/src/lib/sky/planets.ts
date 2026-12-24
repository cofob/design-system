import { fromEcliptic, RAD, type Equatorial } from "./angles";
import { getObliquity } from "./sun";
import { getDays } from "./time";

export type PlanetId = "mercury" | "venus" | "mars" | "jupiter" | "saturn";

/** Semi-major axis, eccentricity, inclination, mean longitude, longitude of the perihelion, longitude of the node. */
type Elements = [number, number, number, number, number, number];

// "Approximate Positions of the Planets" by E. M. Standish, JPL, for the years 1800 to 2050: the values in the year 2000
// and their change in one century.
const orbits: Record<PlanetId | "earth", [start: Elements, change: Elements]> = {
  mercury: [
    [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  ],
  venus: [
    [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255],
    [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  ],
  earth: [
    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  ],
  mars: [
    [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  ],
  jupiter: [
    [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  ],
  saturn: [
    [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  ],
};

/** Position around the Sun in astronomical units. */
function getOrbitPosition(id: keyof typeof orbits, centuries: number) {
  const [start, change] = orbits[id];
  const [axis, eccentricity, inclination, mean, perihelion, node] = start.map(
    (value, index) => value + change[index] * centuries,
  );
  const anomaly = ((mean - perihelion) % 360) * RAD;
  let eccentric = anomaly;
  for (let step = 0; step < 8; step++)
    eccentric -=
      (eccentric - eccentricity * Math.sin(eccentric) - anomaly) / (1 - eccentricity * Math.cos(eccentric));
  const u = axis * (Math.cos(eccentric) - eccentricity);
  const v = axis * Math.sqrt(1 - eccentricity ** 2) * Math.sin(eccentric);
  const [w, o, i] = [(perihelion - node) * RAD, node * RAD, inclination * RAD];
  const a = u * Math.cos(w) - v * Math.sin(w);
  const b = u * Math.sin(w) + v * Math.cos(w);
  return [
    a * Math.cos(o) - b * Math.sin(o) * Math.cos(i),
    a * Math.sin(o) + b * Math.cos(o) * Math.cos(i),
    b * Math.sin(i),
  ];
}

/** Magnitude at one astronomical unit from the Sun and from the Earth, and its change with the phase angle. */
const brightness: Record<PlanetId, (angle: number) => number> = {
  mercury: (angle) => -0.42 + 0.038 * angle - 0.000273 * angle ** 2 + 0.000002 * angle ** 3,
  venus: (angle) => -4.4 + 0.0009 * angle + 0.000239 * angle ** 2 - 0.00000065 * angle ** 3,
  mars: (angle) => -1.52 + 0.016 * angle,
  jupiter: (angle) => -9.4 + 0.005 * angle,
  // Without the rings, which make Saturn up to one magnitude brighter.
  saturn: (angle) => -8.88 + 0.044 * angle,
};

export interface Planet extends Equatorial {
  /** Astronomical units from the Earth. */
  distance: number;
  magnitude: number;
  /** Lit part of the disc, from 0 to 1. */
  illumination: number;
}

/** The error is less than 0.1 degrees until the year 2050. */
export function getPlanet(id: PlanetId, time: number): Planet {
  const days = getDays(time);
  const centuries = days / 36525;
  const position = getOrbitPosition(id, centuries);
  const earth = getOrbitPosition("earth", centuries);
  const [x, y, z] = position.map((value, axis) => value - earth[axis]);
  const distance = Math.hypot(x, y, z);
  const fromSun = Math.hypot(...position);
  const angle =
    Math.acos((fromSun ** 2 + distance ** 2 - Math.hypot(...earth) ** 2) / (2 * fromSun * distance)) / RAD;
  // The orbits are for the equinox of the year 2000. The precession moves them to the date.
  const longitude = Math.atan2(y, x) / RAD + 1.396971 * centuries;
  return {
    ...fromEcliptic(longitude, Math.asin(z / distance) / RAD, getObliquity(days)),
    distance,
    magnitude: 5 * Math.log10(fromSun * distance) + brightness[id](angle),
    illumination: (1 + Math.cos(angle * RAD)) / 2,
  };
}
