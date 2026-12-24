import { LineChart } from "@cofob/design-system-react";

const level = [62, 64, 63, null, null, null, 58, 57, 55, null, 52, 51].map((y, index) => ({
  x: Date.UTC(2026, 11, 3, index * 2),
  y,
}));

const formatY = { style: "unit", unit: "centimeter" } as const;
const series = [{ label: "Bridge", points: level }];

export function LineChartGapsExample() {
  return (
    <LineChart
      label="Water level"
      xType="time"
      minY={40}
      emptyLabel="No measurement"
      formatY={formatY}
      series={series}
    />
  );
}
