import { Meter } from "@cofob/design-system-react";

export function MeterBarOnlyExample() {
  return <Meter aria-label="Battery" value={80} showValue={false} />;
}
