import { Sidebar } from "@cofob/design-system-react";

const groups = [
  {
    id: "settings",
    links: [
      { href: "/settings/profile/", label: "Profile", current: true },
      { href: "/settings/billing/", label: "Billing" },
    ],
  },
];

export function SidebarLabelsExample() {
  return <Sidebar label="Settings" triggerLabel="Settings" closeLabel="Close settings" groups={groups} />;
}
