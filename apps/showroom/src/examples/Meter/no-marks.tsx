import { Meter } from "@cofob/design-system-react";

export function MeterNoMarksExample() {
  return <Meter id="cache" label="Cache" value={64} low={70} high={90} optimum={0} showThresholds={false} />;
}
