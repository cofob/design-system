import { BlueLine, Navbar, ThemeProvider, ThemeToggle } from "@cofob/design-system-react";

const links = [
  { href: "/docs/install/", label: "Install" },
  { href: "/docs/api/", label: "API" },
];

export function NavbarActionsExample() {
  return (
    <ThemeProvider>
      <Navbar
        brand={<BlueLine>Docs</BlueLine>}
        brandLabel="Docs home"
        homeHref="/docs/"
        menuLabel="Documentation"
        links={links}
        actions={<ThemeToggle />}
      />
    </ThemeProvider>
  );
}
