import { Sparkline } from "@cofob/design-system-react";

const load = [41, 43, 42, 44, 43, 42, 45, 43];

export function SparklineRangeExample() {
  return <Sparkline values={load} label="CPU load: steady at 43%" min={0} max={100} area />;
}
