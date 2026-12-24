import { Button, Card, Grid, Heading, Text } from "@cofob/design-system-react";

export function GridAlignExample() {
  return (
    <Grid columns={2} align="center">
      <Card>
        <Heading level={3} size="sm">
          Version 2.1
        </Heading>
        <Text>Fixes keyboard focus in the menu and adds a file upload.</Text>
      </Card>
      <Button variant="secondary">Read more</Button>
    </Grid>
  );
}
