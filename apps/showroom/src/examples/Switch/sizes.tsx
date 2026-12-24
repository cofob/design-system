import { Inline, Switch } from "@cofob/design-system-react";

export function SwitchSizesExample() {
  return (
    <Inline gap="lg">
      <Switch size="sm" label="Small" />
      <Switch size="md" label="Medium" />
      <Switch size="lg" label="Large" />
    </Inline>
  );
}
