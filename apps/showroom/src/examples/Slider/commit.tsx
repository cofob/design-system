import { useState } from "react";
import { Slider, Stack, Text } from "@cofob/design-system-react";

export function SliderCommitExample() {
  const [saved, setSaved] = useState(30);

  return (
    <Stack gap="sm">
      <Slider label="Screen brightness" name="brightness" defaultValue={30} onValueCommit={setSaved} />
      <Text>Saved: {saved}</Text>
    </Stack>
  );
}
