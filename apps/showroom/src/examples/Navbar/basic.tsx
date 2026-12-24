import { Navbar } from "@cofob/design-system-react";

const links = [
  { href: "/blog/", label: "Blog", current: true },
  { href: "/projects/", label: "Projects" },
  { href: "/about/", label: "About" },
];

export function NavbarExample() {
  return <Navbar brand="Field notes" links={links} />;
}
