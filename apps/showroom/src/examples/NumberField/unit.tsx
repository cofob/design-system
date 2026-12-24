import { NumberField, Stack } from "@cofob/design-system-react";
import { MoveHorizontal } from "lucide-react";

export function NumberFieldUnitExample() {
  return (
    <Stack>
      <NumberField label="Angle" name="angle" unit="°" step={15} defaultValue={45} />
      <NumberField
        label="Width"
        name="width"
        leading={<MoveHorizontal />}
        unit="mm"
        showStepButtons={false}
        defaultValue={210}
      />
    </Stack>
  );
}
