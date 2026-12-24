import { LineChart, type LineChartPoint } from "@cofob/design-system-react";
import { getForce, switches, type KeySwitch } from "./switches";

export const MAX_TRAVEL = 4;
/** The test stand stops here. */
export const MAX_FORCE = 100;
const STEPS_PER_MILLIMETER = 50;

function getPoints(item: KeySwitch) {
  const points: LineChartPoint[] = [];
  for (let step = 0; step < item.travel * STEPS_PER_MILLIMETER; step++) {
    const x = step / STEPS_PER_MILLIMETER;
    const y = getForce(item, x);
    if (y >= MAX_FORCE) break;
    points.push({ x, y });
  }
  return [...points, { x: item.travel, y: MAX_FORCE }];
}

const curves = switches.map((item) => ({ id: item.id, label: item.name, points: getPoints(item) }));

interface ForceCurveProps {
  selected: KeySwitch;
  /** Position of the cursor in millimeters. */
  travel: number;
  onTravelChange: (travel: number) => void;
}

/** Force over travel. The other switches are behind the selected one. */
export function ForceCurve({ selected, travel, onTravelChange }: ForceCurveProps) {
  return (
    <LineChart
      label={`Force of ${selected.name}`}
      labelHidden
      series={curves.map(({ id, ...curve }) => ({ ...curve, muted: id !== selected.id }))}
      references={[{ label: `Registers at ${selected.actuation} mm`, from: selected.actuation }]}
      xLabel="Travel"
      yLabel="Force"
      formatX={{ style: "unit", unit: "millimeter" }}
      formatY={(force) => `${Math.round(force)} gf`}
      maxY={MAX_FORCE}
      step={0.1}
      cursor={Math.min(travel, selected.travel)}
      // The cursor stays where it is when the pointer leaves the chart.
      onCursorChange={(next) => next !== null && onTravelChange(next)}
    />
  );
}
