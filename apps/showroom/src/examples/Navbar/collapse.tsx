import { Navbar } from "@cofob/design-system-react";

const links = [
  { href: "/shop/", label: "Shop" },
  { href: "/cart/", label: "Cart" },
];

export function NavbarCollapseExample() {
  return (
    <>
      <Navbar
        brand="Tablet"
        menuLabel="Tablet"
        links={links}
        collapseAt="tablet"
        menuToggleLabel="Shop menu"
      />
      <Navbar brand="Never" menuLabel="Never" links={links} collapseAt="never" />
    </>
  );
}
