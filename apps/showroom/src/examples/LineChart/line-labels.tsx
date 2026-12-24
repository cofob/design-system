import { LineChart } from "@cofob/design-system-react";

const series = [
  {
    label: "Jupiter",
    points: [-12, 3, 18, 31, 42, 51, 56, 58, 56, 51, 42, 31, 18].map((y, index) => ({
      x: Date.UTC(2026, 11, 3, 16 + index),
      y,
    })),
  },
  {
    label: "Saturn",
    muted: true,
    points: [28, 31, 32, 31, 28, 23, 16, 8, -1, -10, -18, -27, -34].map((y, index) => ({
      x: Date.UTC(2026, 11, 3, 16 + index),
      y,
    })),
  },
  {
    label: "Mars",
    muted: true,
    points: [-44, -34, -23, -11, 1, 13, 24, 33, 40, 45, 46, 45, 40].map((y, index) => ({
      x: Date.UTC(2026, 11, 3, 16 + index),
      y,
    })),
  },
];

const formatY = { style: "unit", unit: "degree", unitDisplay: "narrow" } as const;
const references = [{ label: "Dark", from: "2026-12-03T18:00Z", to: "2026-12-04T04:30Z" }];

export function LineChartLineLabelsExample() {
  return (
    <LineChart
      label="Altitude of the planets"
      xType="time"
      minY={0}
      maxY={80}
      formatY={formatY}
      showLineLabels
      series={series}
      references={references}
    />
  );
}
