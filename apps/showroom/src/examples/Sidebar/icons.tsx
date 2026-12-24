import { House, Inbox, Users } from "lucide-react";
import { Sidebar } from "@cofob/design-system-react";

const groups = [
  {
    id: "team",
    links: [
      { href: "/team/", label: "Overview", icon: <House />, current: true },
      { href: "/team/inbox/", label: "Inbox", icon: <Inbox />, badge: 12 },
      { href: "/team/members/", label: "Members", icon: <Users /> },
    ],
  },
];

export function SidebarIconsExample() {
  return <Sidebar label="Team" groups={groups} />;
}
