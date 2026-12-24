import { useState } from "react";
import { SegmentedControl, Stack, Text } from "@cofob/design-system-react";

const alignments = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

export function SegmentedControlControlledExample() {
  const [alignment, setAlignment] = useState("left");

  return (
    <Stack gap="sm">
      <SegmentedControl
        label="Alignment"
        options={alignments}
        value={alignment}
        onValueChange={setAlignment}
      />
      <Text>Alignment: {alignment}</Text>
    </Stack>
  );
}
