import { useState } from "react";
import { Navbar, Text } from "@cofob/design-system-react";

const links = [
  { href: "/inbox/", label: "Inbox" },
  { href: "/sent/", label: "Sent" },
];

export function NavbarControlledExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Navbar brand="Mail" menuLabel="Mail" links={links} open={open} onOpenChange={setOpen} />
      <Text>Small screen menu: {open ? "open" : "closed"}</Text>
    </>
  );
}
