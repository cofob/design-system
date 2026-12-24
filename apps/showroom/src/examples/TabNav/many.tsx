import { TabNav } from "@cofob/design-system-react";

const links = [
  { href: "/account/profile/", label: "Profile" },
  { href: "/account/security/", label: "Security" },
  { href: "/account/notifications/", label: "Notifications" },
  { href: "/account/appearance/", label: "Appearance" },
  { href: "/account/languages/", label: "Languages" },
  { href: "/account/connections/", label: "Connections" },
  { href: "/account/developers/", label: "Developers" },
  { href: "/account/billing/", label: "Billing" },
  { href: "/account/invoices/", label: "Invoices" },
  { href: "/account/members/", label: "Members" },
  { href: "/account/exports/", label: "Exports", current: true },
  { href: "/account/audit-log/", label: "Audit log" },
];

export function TabNavManyExample() {
  return <TabNav label="Account" links={links} />;
}
