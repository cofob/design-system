import { Navbar } from "@cofob/design-system-react";

const links = [
  { href: "/today/", label: "Today" },
  { href: "/week/", label: "Week" },
];

export function NavbarDefaultOpenExample() {
  return <Navbar brand="Calendar" menuLabel="Calendar" links={links} defaultOpen />;
}
