import {
  AppShell,
  Button,
  Code,
  Container,
  Heading,
  Link,
  Section,
  Stack,
  Text,
} from "@cofob/design-system-react";

export function ServerErrorPage() {
  return (
    <AppShell>
      <main>
        <Container size="narrow">
          <Section spacing="lg">
            <Stack align="start">
              <Heading level={1} size="2xl">
                Server error
              </Heading>
              <Text>The server cannot show this page. Try again in a few minutes.</Text>
              <Text>
                If the error stays, write to{" "}
                <Link href="mailto:support@example.com">support@example.com</Link>. Give this code:{" "}
                <Code>7f3a-91c2</Code>
              </Text>
              <Button onClick={() => location.reload()}>Try again</Button>
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
