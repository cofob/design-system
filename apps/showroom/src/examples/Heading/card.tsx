import { Card, Heading, Text } from "@cofob/design-system-react";

export function HeadingCardExample() {
  return (
    <Card>
      <Heading level={3} size="sm">
        Version 2.1
      </Heading>
      <Text tone="muted">Fixes keyboard focus in the menu.</Text>
    </Card>
  );
}
