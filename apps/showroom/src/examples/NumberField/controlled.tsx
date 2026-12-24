import { useState } from "react";
import { NumberField, Stack, Text } from "@cofob/design-system-react";

export function NumberFieldControlledExample() {
  const [nights, setNights] = useState<number | null>(3);

  return (
    <Stack gap="sm">
      <NumberField label="Nights" name="nights" min={1} value={nights} onValueChange={setNights} />
      <Text>Total: €{(nights ?? 0) * 80}</Text>
    </Stack>
  );
}
