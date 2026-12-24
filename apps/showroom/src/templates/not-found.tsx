import { AppShell, Container, Heading, Link, Section, Stack, Text } from "@cofob/design-system-react";

export function NotFoundPage() {
  return (
    <AppShell>
      <main>
        <Container size="narrow">
          <Section spacing="lg">
            <Stack>
              <Heading level={1} size="2xl">
                Page not found
              </Heading>
              <Text>The address is wrong, or the page was deleted.</Text>
              <Link href="/">Home page</Link>
            </Stack>
          </Section>
        </Container>
      </main>
    </AppShell>
  );
}
