import { AppShell, Container, Footer, Heading, Navbar, Sidebar, SkipLink } from "@cofob/design-system-react";

const groups = [
  {
    id: "admin",
    links: [
      { href: "/admin/orders/", label: "Orders", current: true },
      { href: "/admin/customers/", label: "Customers" },
    ],
  },
];

export function AppShellSidebarExample() {
  return (
    <AppShell>
      <SkipLink targetId="orders" />
      <header>
        <Navbar brand="Shop" menuLabel="Primary" collapseAt="never" links={[]} />
      </header>
      <Sidebar label="Admin" groups={groups} />
      <main id="orders" tabIndex={-1}>
        <Container>
          <Heading level={1}>Orders</Heading>
        </Container>
      </main>
      <Footer brand="Shop" legal="© 2026 Shop" />
    </AppShell>
  );
}
