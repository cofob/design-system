import { NumberField } from "@cofob/design-system-react";

export function NumberFieldScrubExample() {
  return (
    <NumberField
      label="Blur"
      hint="Drag the label. Shift is faster."
      name="blur"
      unit="px"
      scrub
      min={0}
      defaultValue={12}
    />
  );
}
