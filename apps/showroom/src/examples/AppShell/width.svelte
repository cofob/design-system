<script lang="ts">
  import { AppShell, Container, Heading, Navbar } from "@cofob/design-system-svelte";
</script>

<AppShell width="wide">
  <Navbar brand="Field notes" links={[{ href: "/entries/", label: "Entries" }]} />
  <main>
    <Container>
      <Heading level={1}>Latest entries</Heading>
    </Container>
  </main>
</AppShell>
