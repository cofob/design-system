import { Navbar } from "@cofob/design-system-react";

const links = [
  { href: "/photos/", label: "Photos" },
  { href: "/albums/", label: "Albums" },
];

export function NavbarMenuExample() {
  return (
    <Navbar brand="Gallery" menuLabel="Gallery" links={links} menuVariant="flush" surface="translucent" />
  );
}
