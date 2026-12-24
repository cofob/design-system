import { Sparkline } from "@cofob/design-system-react";

const requests = [12, 18, 15, 22, 19, 28, 34, 31, 42, 48];

export function SparklineBasicExample() {
  return <Sparkline values={requests} label="Requests: up from 12 to 48" />;
}
