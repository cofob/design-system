import { getSwitch } from "../switches/switches";
import { cables, caseColors, find, keycapSets, materials, type Configuration } from "./options";

/** One sentence with the main values, for screen readers and the order. */
export function describe(config: Configuration) {
  const color = find(caseColors[config.material], config.color).label.toLowerCase();
  const parts = [
    `${config.layout} keys`,
    `${find(materials, config.material).label.toLowerCase()} case in ${color}`,
    `keycaps in ${find(keycapSets, config.keycaps).label.toLowerCase()}`,
    `${getSwitch(config.switch).name} switches`,
    config.cable === "wireless" ? "wireless" : `${find(cables, config.cable).label.toLowerCase()} cable`,
  ];
  if (config.knob) parts.push("a knob");
  if (config.engraving.trim()) parts.push(`engraving “${config.engraving.trim()}”`);
  return parts.join(", ");
}
