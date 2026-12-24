<script lang="ts">
  import { AppShell, Container, Footer, Heading, Navbar, SkipLink } from "@cofob/design-system-svelte";

  const links = [
    { href: "/blog/", label: "Blog", current: true },
    { href: "/projects/", label: "Projects" },
  ];
</script>

<AppShell>
  <SkipLink href="#entries" />
  <header>
    <Navbar brand="Field notes" menuLabel="Primary" {links} />
  </header>
  <main id="entries" tabindex="-1">
    <Container>
      <Heading level={1}>Latest entries</Heading>
    </Container>
  </main>
  <Footer brand="Field notes" copyright="© 2026 Field notes" />
</AppShell>
