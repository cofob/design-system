import { useState } from "react";
import { ColorField, Stack, Text } from "@cofob/design-system-react";

export function ColorFieldControlledExample() {
  const [color, setColor] = useState("#7c3aed");
  const [saved, setSaved] = useState(color);

  return (
    <Stack gap="sm">
      <ColorField
        label="Label color"
        name="label-color"
        value={color}
        onValueChange={setColor}
        onValueCommit={setSaved}
      />
      <Text>
        Current: {color}. Saved: {saved}
      </Text>
    </Stack>
  );
}
