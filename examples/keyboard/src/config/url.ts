import {
  cableColors,
  cables,
  caseColors,
  defaultConfiguration,
  keycapSets,
  layouts,
  legendPositions,
  letterLayouts,
  materials,
  MAX_ENGRAVING,
  profiles,
  type Configuration,
} from "./options";
import { switches } from "../switches/switches";

const choices = {
  layout: layouts,
  material: materials,
  profile: profiles,
  keycaps: keycapSets,
  legends: legendPositions,
  letters: letterLayouts,
  switch: switches,
  cable: cables,
  cableColor: cableColors,
} as const;

/** Only the values that are not the default are in the query. */
export function toQuery(config: Configuration) {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(config))
    if (value !== defaultConfiguration[name as keyof Configuration]) query.set(name, String(value));
  return query.toString();
}

/** Unknown names and values are ignored, because a person can edit the address. */
export function fromQuery(search: string): Configuration {
  const query = new URLSearchParams(search);
  const config: Configuration = { ...defaultConfiguration };
  for (const [name, options] of Object.entries(choices)) {
    const value = query.get(name);
    if (options.some(({ id }) => id === value)) Object.assign(config, { [name]: value });
  }
  const colors = caseColors[config.material];
  config.color = colors.find(({ id }) => id === query.get("color"))?.id ?? colors[0].id;
  const tent = Number(query.get("tent") ?? config.tent);
  if (Number.isInteger(tent) && tent >= 0 && tent <= 15) config.tent = tent;
  config.knob = query.get("knob") !== "false";
  config.engraving = (query.get("engraving") ?? "").slice(0, MAX_ENGRAVING);
  return config;
}
