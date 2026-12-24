import type { Equatorial } from "./angles";
import { deepSkyObjects, getConstellationName, mainStars } from "./catalog";
import { getMoon, getPhaseName } from "./moon";
import { getPlanet, type PlanetId } from "./planets";

export type ObjectGroup = "planets" | "stars" | "deep-sky";

/** Something that has a name and that visitors can select on the map. */
export interface SkyObject {
  id: string;
  name: string;
  type: string;
  group: ObjectGroup;
  getPosition: (time: number) => Equatorial;
  getMagnitude: (time: number) => number;
  /** Facts for the panel of the object. */
  getDetails: (time: number) => { term: string; description: string }[];
}

const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const percent = (value: number) => `${Math.round(value * 100)}%`;

const moon: SkyObject = {
  id: "moon",
  name: "Moon",
  type: "Moon",
  group: "planets",
  getPosition: getMoon,
  getMagnitude: () => -12,
  getDetails(time) {
    const { phase, illumination, distance } = getMoon(time);
    return [
      { term: "Phase", description: `${getPhaseName(phase)}, ${percent(illumination)} lit` },
      { term: "Distance", description: `${number.format(Math.round(distance / 100) * 100)} km` },
    ];
  },
};

const planetNames: Record<PlanetId, string> = {
  mercury: "Mercury",
  venus: "Venus",
  mars: "Mars",
  jupiter: "Jupiter",
  saturn: "Saturn",
};

const planets = Object.entries(planetNames).map(([key, name]): SkyObject => {
  const id = key as PlanetId;
  return {
    id,
    name,
    type: "Planet",
    group: "planets",
    getPosition: (time) => getPlanet(id, time),
    getMagnitude: (time) => getPlanet(id, time).magnitude,
    getDetails(time) {
      const { distance, illumination, magnitude } = getPlanet(id, time);
      return [
        { term: "Magnitude", description: number.format(magnitude) },
        { term: "Lit part", description: percent(illumination) },
        { term: "Distance", description: `${number.format(distance * 149.6)} million km` },
      ];
    },
  };
});

const greek: Record<string, string> = {
  Alp: "Alpha",
  Bet: "Beta",
  Gam: "Gamma",
  Del: "Delta",
  Eps: "Epsilon",
  Zet: "Zeta",
  Eta: "Eta",
  The: "Theta",
  Iot: "Iota",
  Kap: "Kappa",
  Lam: "Lambda",
  Mu: "Mu",
  Nu: "Nu",
  Xi: "Xi",
  Omi: "Omicron",
  Pi: "Pi",
  Rho: "Rho",
  Sig: "Sigma",
  Tau: "Tau",
  Ups: "Upsilon",
  Phi: "Phi",
  Chi: "Chi",
  Psi: "Psi",
  Ome: "Omega",
};

/** Formula of F. J. Ballesteros for the temperature of the surface from the color. */
const getTemperature = (color: number) => 4600 * (1 / (0.92 * color + 1.7) + 1 / (0.92 * color + 0.62));

const stars = mainStars
  .filter((star) => star.name)
  .map((star): SkyObject => {
    const [letter, constellation] = star.designation.split(" ");
    return {
      id: star.name!.toLowerCase().replaceAll(" ", "-"),
      name: star.name!,
      type: "Star",
      group: "stars",
      getPosition: () => star,
      getMagnitude: () => star.magnitude,
      getDetails: () => [
        {
          term: "Designation",
          description: `${greek[letter.replace(/\d$/, "")] ?? letter}, ${getConstellationName(constellation)}`,
        },
        { term: "Magnitude", description: number.format(star.magnitude) },
        {
          term: "Surface",
          description: `${number.format(Math.round(getTemperature(star.color) / 100) * 100)} K`,
        },
      ],
    };
  });

const deepSky = deepSkyObjects.map((object): SkyObject => ({
  id: object.id,
  name: object.name,
  type: object.type,
  group: "deep-sky",
  getPosition: () => object,
  getMagnitude: () => object.magnitude,
  getDetails: () => [
    { term: "Magnitude", description: number.format(object.magnitude) },
    { term: "Distance", description: `${number.format(object.distance)} light-years` },
  ],
}));

export const skyObjects: SkyObject[] = [moon, ...planets, ...deepSky, ...stars];
const byId = new Map(skyObjects.map((object) => [object.id, object]));
export const getObject = (id: string) => byId.get(id);

/** What a visitor needs to see an object of this magnitude from the observatory. */
export function getEquipment(magnitude: number) {
  if (magnitude < 5) return "Eye";
  return magnitude < 7 ? "Binoculars" : "Telescope";
}
