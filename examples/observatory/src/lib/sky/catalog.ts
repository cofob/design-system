import { fromEcliptic, RAD, turn, type Equatorial } from "./angles";
import data from "./catalog.json";
import { getDays } from "./time";

export interface Star extends Equatorial {
  magnitude: number;
  /** Difference between the blue and the green brightness: 0 is white, 1.5 is orange. */
  color: number;
}

export interface MainStar extends Star {
  /** Bayer letter or Flamsteed number, and the constellation, such as `Alp CMa`. */
  designation: string;
  name?: string;
}

// The catalog has the positions of the year 2000. In 27 years the axis of the Earth moves them by 0.4 degrees, which is
// almost the size of the Moon. The own motion of the stars is too small for this map.
const YEAR = 2027;
const obliquity = 23.4393;
const precession = ((getDays(Date.UTC(YEAR, 0, 1)) / 36525) * 1.396971) % 360;

function moveToDate(ra: number, dec: number): Equatorial {
  const sine =
    Math.sin(dec * RAD) * Math.cos(obliquity * RAD) -
    Math.cos(dec * RAD) * Math.sin(obliquity * RAD) * Math.sin(ra * RAD);
  const longitude = Math.atan2(
    Math.sin(ra * RAD) * Math.cos(obliquity * RAD) + Math.tan(dec * RAD) * Math.sin(obliquity * RAD),
    Math.cos(ra * RAD),
  );
  return fromEcliptic(turn(longitude / RAD + precession), Math.asin(sine) / RAD, obliquity);
}

/** The stars of the constellation lines and all other stars up to magnitude 3.1. */
export const mainStars: MainStar[] = data.stars.map((line) => {
  const [ra, dec, magnitude, color, letter, constellation, ...name] = line.split(" ");
  return {
    ...moveToDate(Number(ra), Number(dec)),
    magnitude: Number(magnitude),
    color: Number(color),
    designation: `${letter} ${constellation}`,
    name: name.join(" ") || undefined,
  };
});

/** Stars up to magnitude 5.2, without a name. The file has three integers for each star. */
export const faintStars: Star[] = [];
const numbers = data.faint.split(" ").map(Number);
for (let index = 0; index < numbers.length; index += 3)
  faintStars.push({
    ...moveToDate(numbers[index] / 50, numbers[index + 1] / 50),
    magnitude: numbers[index + 2] / 10,
    color: 0.4,
  });

export interface DeepSkyObject extends Equatorial {
  id: string;
  name: string;
  type: string;
  magnitude: number;
  /** Light-years. */
  distance: number;
}

const deepSky: [string, string, string, number, number, number, number][] = [
  ["m31", "Andromeda Galaxy, M31", "Galaxy", 10.685, 41.269, 3.4, 2_500_000],
  ["m33", "Triangulum Galaxy, M33", "Galaxy", 23.462, 30.66, 5.7, 2_700_000],
  ["m81", "Bode’s Galaxy, M81", "Galaxy", 148.888, 69.065, 6.9, 12_000_000],
  ["m51", "Whirlpool Galaxy, M51", "Galaxy", 202.47, 47.195, 8.4, 31_000_000],
  ["m42", "Orion Nebula, M42", "Nebula", 83.822, -5.391, 4, 1_340],
  ["m8", "Lagoon Nebula, M8", "Nebula", 270.92, -24.38, 6, 4_100],
  ["m57", "Ring Nebula, M57", "Nebula", 283.396, 33.029, 8.8, 2_600],
  ["m27", "Dumbbell Nebula, M27", "Nebula", 299.902, 22.721, 7.5, 1_360],
  ["m45", "Pleiades, M45", "Open cluster", 56.75, 24.117, 1.6, 440],
  ["hyades", "Hyades", "Open cluster", 66.75, 15.87, 0.5, 153],
  ["m44", "Beehive Cluster, M44", "Open cluster", 130.1, 19.67, 3.7, 580],
  ["h-chi", "Double Cluster", "Open cluster", 34.75, 57.13, 3.7, 7_500],
  ["m35", "M35", "Open cluster", 92.25, 24.34, 5.3, 2_800],
  ["m41", "M41", "Open cluster", 101.5, -20.72, 4.5, 2_300],
  ["m11", "Wild Duck Cluster, M11", "Open cluster", 282.77, -6.27, 6.3, 6_200],
  ["m13", "Hercules Cluster, M13", "Globular cluster", 250.423, 36.46, 5.8, 22_200],
  ["m92", "M92", "Globular cluster", 259.281, 43.136, 6.3, 26_700],
  ["m5", "M5", "Globular cluster", 229.638, 2.081, 5.6, 24_500],
  ["m15", "M15", "Globular cluster", 322.493, 12.167, 6.2, 33_600],
];

export const deepSkyObjects: DeepSkyObject[] = deepSky.map(
  ([id, name, type, ra, dec, magnitude, distance]) => ({
    id,
    name,
    type,
    magnitude,
    distance,
    ...moveToDate(ra, dec),
  }),
);

const constellationNames: Record<string, string> = {
  And: "Andromeda",
  Aql: "Aquila",
  Aqr: "Aquarius",
  Ari: "Aries",
  Aur: "Auriga",
  Boo: "Boötes",
  Cap: "Capricornus",
  Cas: "Cassiopeia",
  Cen: "Centaurus",
  Cep: "Cepheus",
  Cet: "Cetus",
  CMa: "Canis Major",
  CMi: "Canis Minor",
  Cnc: "Cancer",
  Col: "Columba",
  Com: "Coma Berenices",
  CrB: "Corona Borealis",
  Crv: "Corvus",
  CVn: "Canes Venatici",
  Cyg: "Cygnus",
  Del: "Delphinus",
  Dra: "Draco",
  Equ: "Equuleus",
  Eri: "Eridanus",
  For: "Fornax",
  Gem: "Gemini",
  Gru: "Grus",
  Her: "Hercules",
  Hya: "Hydra",
  Lac: "Lacerta",
  Leo: "Leo",
  Lep: "Lepus",
  Lib: "Libra",
  Lup: "Lupus",
  Lyn: "Lynx",
  Lyr: "Lyra",
  Oph: "Ophiuchus",
  Ori: "Orion",
  Peg: "Pegasus",
  Per: "Perseus",
  Phe: "Phoenix",
  PsA: "Piscis Austrinus",
  Psc: "Pisces",
  Pup: "Puppis",
  Sco: "Scorpius",
  Ser: "Serpens",
  Sge: "Sagitta",
  Sgr: "Sagittarius",
  Tau: "Taurus",
  Tri: "Triangulum",
  UMa: "Ursa Major",
  UMi: "Ursa Minor",
  Vel: "Vela",
  Vir: "Virgo",
};

export const getConstellationName = (id: string) => constellationNames[id] ?? id;

export interface Constellation {
  name: string;
  lines: MainStar[][];
}

export const constellations: Constellation[] = Object.entries(data.lines).map(([id, lines]) => ({
  name: getConstellationName(id),
  lines: lines.map((line) => line.split(" ").map((index) => mainStars[Number(index)])),
}));
