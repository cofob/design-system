export const RAD = Math.PI / 180;

/** Between 0 and 360 degrees. */
export const turn = (angle: number) => ((angle % 360) + 360) % 360;

/** Right ascension and declination in degrees. */
export interface Equatorial {
  ra: number;
  dec: number;
}

/** Azimuth from north to east, and altitude above the horizon, in degrees. */
export interface Horizontal {
  azimuth: number;
  altitude: number;
}

export function getSeparation(a: Equatorial, b: Equatorial) {
  const cosine =
    Math.sin(a.dec * RAD) * Math.sin(b.dec * RAD) +
    Math.cos(a.dec * RAD) * Math.cos(b.dec * RAD) * Math.cos((a.ra - b.ra) * RAD);
  return Math.acos(Math.min(1, Math.max(-1, cosine))) / RAD;
}

/** Ecliptic longitude and latitude to right ascension and declination. */
export function fromEcliptic(longitude: number, latitude: number, obliquity: number): Equatorial {
  const [l, b, e] = [longitude * RAD, latitude * RAD, obliquity * RAD];
  const x = Math.cos(b) * Math.cos(l);
  const y = Math.cos(e) * Math.cos(b) * Math.sin(l) - Math.sin(e) * Math.sin(b);
  const z = Math.sin(e) * Math.cos(b) * Math.sin(l) + Math.cos(e) * Math.sin(b);
  return { ra: turn(Math.atan2(y, x) / RAD), dec: Math.asin(z) / RAD };
}

const directions = [
  ["N", "north"],
  ["NE", "northeast"],
  ["E", "east"],
  ["SE", "southeast"],
  ["S", "south"],
  ["SW", "southwest"],
  ["W", "west"],
  ["NW", "northwest"],
];

export const compass = directions.map(([label], index) => ({ label, azimuth: index * 45 }));

/** Such as `southeast`. */
export const getDirection = (azimuth: number) => directions[Math.round(turn(azimuth) / 45) % 8][1];
