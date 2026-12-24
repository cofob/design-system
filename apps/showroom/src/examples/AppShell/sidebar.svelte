<script lang="ts">
  import {
    AppShell,
    Container,
    Footer,
    Heading,
    Navbar,
    Sidebar,
    SkipLink,
  } from "@cofob/design-system-svelte";

  const groups = [
    {
      id: "admin",
      links: [
        { href: "/admin/orders/", label: "Orders", current: true },
        { href: "/admin/customers/", label: "Customers" },
      ],
    },
  ];
</script>

<AppShell>
  <SkipLink href="#orders" />
  <header>
    <Navbar brand="Shop" menuLabel="Primary" collapseAt="never" />
  </header>
  <Sidebar label="Admin" {groups} />
  <main id="orders" tabindex="-1">
    <Container>
      <Heading level={1}>Orders</Heading>
    </Container>
  </main>
  <Footer brand="Shop" copyright="© 2026 Shop" />
</AppShell>
