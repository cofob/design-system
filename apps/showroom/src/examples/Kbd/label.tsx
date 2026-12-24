import { Inline, Kbd } from "@cofob/design-system-react";

export function KbdLabelExample() {
  return (
    <Inline gap="sm">
      <Kbd label="Caps Lock">⇪</Kbd>
      <Kbd keys={["⌘", "."]} label="Command and period" />
    </Inline>
  );
}
