import { Progress } from "@cofob/design-system-react";

export function ProgressValueLabelExample() {
  return <Progress label="Uploading images" value={3} max={4} valueLabel="3 of 4 files" />;
}
