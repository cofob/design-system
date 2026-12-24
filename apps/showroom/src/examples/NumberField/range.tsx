import { NumberField } from "@cofob/design-system-react";

export function NumberFieldRangeExample() {
  return (
    <NumberField
      label="Port"
      name="port"
      hint="From 1024 to 65535."
      min={1024}
      max={65535}
      defaultValue={8080}
    />
  );
}
