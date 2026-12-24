import { NumberField } from "@cofob/design-system-react";

export function NumberFieldCalculateExample() {
  return (
    <NumberField
      label="Column width"
      hint="Type 960/7 and press Enter."
      name="column-width"
      unit="px"
      calculate
      maximumFractionDigits={2}
      min={0}
      defaultValue={320}
    />
  );
}
