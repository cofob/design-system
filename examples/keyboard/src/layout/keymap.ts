import type { Configuration } from "../config/options";
import { getHalves } from "./layout";
import { getKeymapName } from "./legends";

const symbols = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
const arrows: Record<string, string> = { KeyH: "left", KeyJ: "down", KeyK: "up", KeyL: "right" };

/** The default keymap file for the selected layout and letters. */
export function createKeymap(config: Configuration) {
  const halves = getHalves(config.layout);
  const rows = [...new Set(halves[0].keys.map(({ row }) => row))].sort();
  const getRow = (row: number, getName: (code: string, column: number) => string) =>
    halves
      .flatMap(({ keys }) => keys.filter((key) => key.row === row).sort((a, b) => a.x - b.x))
      .map(({ code }, column) => JSON.stringify(getName(code, column)))
      .join(", ");
  const getLayer = (getName: (code: string, column: number, row: number) => string) =>
    rows.map((row) => `  [${getRow(row, (code, column) => getName(code, column, row))}],`).join("\n");

  const base = getLayer((code) => getKeymapName(code, config.letters));
  const outer = config.layout === "36" ? 0 : 1;
  const functions = getLayer((code, column, row) => {
    if (row === 4) return code === "AltRight" ? "fn" : "same";
    if (row === 1) return symbols[column - outer] ?? "none";
    if (row === 0) return `f${column + 1}`;
    return arrows[code] ?? "none";
  });
  const knob = config.knob ? '\n[knob]\nturn = ["volume_down", "volume_up"]\npress = "mute"\n' : "";
  return `[keyboard]
model = "skerry-${config.layout}"
debounce_ms = 5
${knob}
[layers.base]
keys = [
${base}
]

[layers.fn]
keys = [
${functions}
]
`;
}
