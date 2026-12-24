import { AppShell, Container, Heading } from "@cofob/design-system-react";

export function AppShellExample() {
  return (
    <AppShell>
      <header>
        <Container>Field notes</Container>
      </header>
      <main>
        <Container>
          <Heading level={1}>Latest entries</Heading>
        </Container>
      </main>
      <footer>
        <Container>Published under CC BY 4.0</Container>
      </footer>
    </AppShell>
  );
}
