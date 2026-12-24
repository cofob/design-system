import { ColorField, Stack } from "@cofob/design-system-react";

export function ColorFieldStatesExample() {
  return (
    <Stack>
      <ColorField label="Border" name="border" hint="Leave it empty for no border." />
      <ColorField
        label="Text"
        name="text"
        error="The contrast with the background is too low."
        defaultValue="#d4d4d8"
      />
      <ColorField label="Background" name="background" disabled defaultValue="#fafafa" />
    </Stack>
  );
}
