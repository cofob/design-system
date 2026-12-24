import { Meter } from "@cofob/design-system-react";

export function MeterRangeExample() {
  return <Meter label="Room temperature" value={21} min={10} max={30} valueLabel="21 °C" />;
}
