import { useState } from "react";
import { NumberField, Stack, Text } from "@cofob/design-system-react";

export function NumberFieldMixedExample() {
  const [sizes, setSizes] = useState([12, 16, 20]);

  return (
    <Stack gap="sm">
      <NumberField
        label="Font size of 3 layers"
        name="font-size"
        min={1}
        value={sizes[0]!}
        mixed={sizes.some((size) => size !== sizes[0])}
        mixedLabel="Different sizes"
        onValueChange={(size) => {
          if (size !== null) setSizes(sizes.map(() => size));
        }}
      />
      <Text>Layers: {sizes.join(", ")}</Text>
    </Stack>
  );
}
