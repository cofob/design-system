import { Card, Heading, Text } from "@cofob/design-system-react";

export function CardLinkExample() {
  return (
    <Card href="/reports/" variant="interactive">
      <Heading level={3} size="sm">
        Reports
      </Heading>
      <Text>Open the weekly summary.</Text>
    </Card>
  );
}
