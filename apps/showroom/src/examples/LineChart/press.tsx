import { LineChart, Slider, Stack } from "@cofob/design-system-react";
import { useState } from "react";

const getPoints = (peak: number, end: number) =>
  Array.from({ length: 81 }, (_, index) => {
    const x = index / 20;
    return { x, y: 30 + 15 * x + peak * Math.exp(-((x - 1.4) ** 2) * 4) + (x > end ? (x - end) * 300 : 0) };
  });
const series = [
  { label: "Brown", points: getPoints(20, 3.8) },
  { label: "Red", muted: true, points: getPoints(0, 3.7) },
  { label: "Blue", muted: true, points: getPoints(32, 3.9) },
];
const references = [{ label: "Registers at 1.9 mm", from: 1.9 }];
const formatForce = (value: number) => `${Math.round(value)} gf`;
const formatTravel = (value: number) => `${value.toFixed(1)} mm`;

export function LineChartPressExample() {
  const [travel, setTravel] = useState(1.4);
  return (
    <Stack>
      <LineChart
        label="Force of a switch"
        labelHidden
        yLabel="Force"
        xLabel="Travel"
        series={series}
        references={references}
        maxY={100}
        formatX={formatTravel}
        formatY={formatForce}
        step={0.1}
        cursorMode="press"
        cursor={travel}
        onCursorChange={(x) => setTravel(x ?? 0)}
      />
      <Slider
        label="Travel"
        min={0}
        max={4}
        step={0.1}
        value={travel}
        formatValue={formatTravel}
        onValueChange={setTravel}
      />
    </Stack>
  );
}
