import { useState } from "react";
import { AnimatedStickerToggle, Stack, Text } from "@cofob/design-system-react";

export function AnimatedStickerToggleControlledExample() {
  const [enabled, setEnabled] = useState(true);
  return (
    <Stack gap="sm">
      <AnimatedStickerToggle label="Sticker motion" enabled={enabled} onEnabledChange={setEnabled} />
      <Text>{enabled ? "On" : "Off"}</Text>
    </Stack>
  );
}
