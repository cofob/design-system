import { useState } from "react";
import { Slider, Stack } from "@cofob/design-system-react";

export function SliderControlledExample() {
  const [size, setSize] = useState(16);

  return (
    <Stack>
      <Slider label="Font size" name="fontSize" min={12} max={24} value={size} onValueChange={setSize} />
      <span style={{ fontSize: size }}>Field notes</span>
    </Stack>
  );
}
