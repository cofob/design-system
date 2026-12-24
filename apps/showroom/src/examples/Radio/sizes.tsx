import { Inline, Radio } from "@cofob/design-system-react";

export function RadioSizesExample() {
  return (
    <Inline gap="lg" role="group" aria-label="Sizes">
      <Radio name="size" value="sm" size="sm" label="Small" />
      <Radio name="size" value="md" size="md" label="Medium" />
      <Radio name="size" value="lg" size="lg" label="Large" />
    </Inline>
  );
}
