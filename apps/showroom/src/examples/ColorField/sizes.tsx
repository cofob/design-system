import { ColorField, Stack } from "@cofob/design-system-react";

export function ColorFieldSizesExample() {
  return (
    <Stack>
      <ColorField label="Small" name="small" size="sm" defaultValue="#16a34a" />
      <ColorField label="Medium" name="medium" size="md" defaultValue="#ca8a04" />
      <ColorField label="Large" name="large" size="lg" defaultValue="#dc2626" />
    </Stack>
  );
}
