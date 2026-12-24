import { Button, Container, Inline, Text } from "@cofob/design-system-react";

export function InlineToolbarExample() {
  return (
    <Container>
      <Inline justify="between">
        <Text as="span">3 files selected</Text>
        <Inline gap="sm">
          <Button variant="secondary">Move</Button>
          <Button>Download</Button>
        </Inline>
      </Inline>
    </Container>
  );
}
