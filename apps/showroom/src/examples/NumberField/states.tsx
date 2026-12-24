import { NumberField, Stack } from "@cofob/design-system-react";

export function NumberFieldStatesExample() {
  return (
    <Stack>
      <NumberField label="Copies" name="copies" error="Enter the number of copies." />
      <NumberField label="Seats" name="seats" defaultValue={5} disabled />
    </Stack>
  );
}
