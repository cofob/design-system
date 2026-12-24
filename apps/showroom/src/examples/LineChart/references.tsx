import { LineChart } from "@cofob/design-system-react";
import type { LineChartReference } from "@cofob/design-system-react";

const times = [182, 175, 170, 178, 240, 310, 420, 365, 290, 230, 205, 190].map((y, index) => ({
  x: Date.UTC(2026, 11, 3, index * 2),
  y,
}));

const formatY = { style: "unit", unit: "millisecond" } as const;
const series = [{ label: "API", points: times }];
const references: LineChartReference[] = [
  { label: "Deployment", from: "2026-12-03T09:30Z" },
  { label: "Maintenance", from: "2026-12-03T14:00Z", to: "2026-12-03T17:00Z" },
  { label: "Limit 400 ms", axis: "y", from: 400 },
];

export function LineChartReferencesExample() {
  return (
    <LineChart label="Response time" xType="time" formatY={formatY} series={series} references={references} />
  );
}
