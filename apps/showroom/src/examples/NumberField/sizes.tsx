import { NumberField, Stack } from "@cofob/design-system-react";

export function NumberFieldSizesExample() {
  return (
    <Stack>
      <NumberField label="Small" size="sm" defaultValue={1} />
      <NumberField label="Medium" size="md" defaultValue={1} />
      <NumberField label="Large" size="lg" defaultValue={1} />
    </Stack>
  );
}
