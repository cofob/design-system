import { Card, Inline } from "@cofob/design-system-react";

export function InlineStretchExample() {
  return (
    <Inline align="stretch" gap="xs">
      <Card padding="sm">Draft</Card>
      <Card padding="sm">
        Published
        <br />
        20 July 2026
      </Card>
    </Inline>
  );
}
