import { FieldRow, NumberField } from "@cofob/design-system-react";

export function FieldRowBasicExample() {
  return (
    <FieldRow label="Size in centimeters">
      <NumberField aria-label="Width" defaultValue={80} />
      <NumberField aria-label="Height" defaultValue={200} />
    </FieldRow>
  );
}
