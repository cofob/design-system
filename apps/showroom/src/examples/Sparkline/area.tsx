import { Sparkline } from "@cofob/design-system-react";

const errors = [2, 3, 2, 5, 4, 9, 14, 11];

export function SparklineAreaExample() {
  return <Sparkline values={errors} label="Errors: up from 2 to 11" tone="danger" area />;
}
