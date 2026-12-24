import { Split, Text } from "@cofob/design-system-react";

export function SplitNarrowSideExample() {
  return (
    <Split narrowSide="hidden" sidePosition="end" side={<Text tone="muted">Written by Ada in May</Text>}>
      <Text>The old printer works again. It needed a new belt.</Text>
    </Split>
  );
}
