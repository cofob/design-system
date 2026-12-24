import { Heading, Inline, Text } from "@cofob/design-system-react";

export function InlineAlignExample() {
  return (
    <Inline align="baseline">
      <Heading level={3}>Version 2.1</Heading>
      <Text as="span" tone="muted">
        20 July 2026
      </Text>
    </Inline>
  );
}
