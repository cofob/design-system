import { Checkbox, Inline } from "@cofob/design-system-react";

export function CheckboxSizesExample() {
  return (
    <Inline gap="lg">
      <Checkbox size="sm" label="Small" />
      <Checkbox size="md" label="Medium" />
      <Checkbox size="lg" label="Large" />
    </Inline>
  );
}
