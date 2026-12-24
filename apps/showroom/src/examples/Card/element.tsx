import { Card, Heading, Text } from "@cofob/design-system-react";

export function CardElementExample() {
  return (
    <Card as="article" aria-labelledby="note-title">
      <Heading level={3} size="sm" id="note-title">
        Release notes
      </Heading>
      <Text>Version 2.0 adds a table component.</Text>
    </Card>
  );
}
