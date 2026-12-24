import { NumberField, Stack } from "@cofob/design-system-react";

export function NumberFieldStepExample() {
  return (
    <Stack>
      <NumberField label="Opacity" name="opacity" min={0} max={1} step={0.1} defaultValue={0.5} />
      <NumberField label="Weight, kg" name="weight" min={0} step="any" defaultValue={2.35} />
    </Stack>
  );
}
