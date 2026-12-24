import { AppShell, Container, Footer, Heading, Navbar, SkipLink } from "@cofob/design-system-react";

const links = [
  { href: "/blog/", label: "Blog", current: true },
  { href: "/projects/", label: "Projects" },
];

export function AppShellNavigationExample() {
  return (
    <AppShell>
      <SkipLink targetId="entries" />
      <header>
        <Navbar brand="Field notes" menuLabel="Primary" links={links} />
      </header>
      <main id="entries" tabIndex={-1}>
        <Container>
          <Heading level={1}>Latest entries</Heading>
        </Container>
      </main>
      <Footer brand="Field notes" legal="© 2026 Field notes" />
    </AppShell>
  );
}
