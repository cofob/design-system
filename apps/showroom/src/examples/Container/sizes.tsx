import { Card, Container, Stack } from "@cofob/design-system-react";

export function ContainerSizesExample() {
  return (
    <Stack gap="sm" style={{ inlineSize: "100%" }}>
      <Container size="narrow">
        <Card>Narrow</Card>
      </Container>
      <Container size="default">
        <Card>Default</Card>
      </Container>
      <Container size="wide">
        <Card>Wide</Card>
      </Container>
      <Container size="full">
        <Card>Full</Card>
      </Container>
    </Stack>
  );
}
