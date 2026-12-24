import { Inline, Text } from "@cofob/design-system-react";

export function TextElementExample() {
  return (
    <Inline gap="sm">
      <Text as="span">Version 2.1</Text>
      <Text as="span" size="sm" tone="muted">
        20 July 2026
      </Text>
    </Inline>
  );
}
