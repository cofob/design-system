import { Sidebar } from "@cofob/design-system-react";

const groups = [
  {
    id: "site",
    links: [
      { href: "/components/", label: "Components", current: true },
      { href: "/foundations/", label: "Foundations" },
      { href: "/installation/", label: "Installation" },
    ],
  },
];

export function SidebarExample() {
  return <Sidebar groups={groups} />;
}
