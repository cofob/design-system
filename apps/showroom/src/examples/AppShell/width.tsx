import { AppShell, Container, Heading, Navbar } from "@cofob/design-system-react";

export function AppShellWidthExample() {
  return (
    <AppShell width="wide">
      <Navbar brand="Field notes" links={[{ href: "/entries/", label: "Entries" }]} />
      <main>
        <Container>
          <Heading level={1}>Latest entries</Heading>
        </Container>
      </main>
    </AppShell>
  );
}
