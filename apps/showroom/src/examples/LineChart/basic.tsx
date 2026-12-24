import { LineChart } from "@cofob/design-system-react";

const temperature = [19, 31, 45, 58, 69, 79, 88, 95, 99].map((y, index) => ({ x: index * 5, y }));

const series = [{ label: "Kettle", points: temperature }];

export function LineChartBasicExample() {
  return <LineChart label="Water temperature" xLabel="Minutes" series={series} />;
}
