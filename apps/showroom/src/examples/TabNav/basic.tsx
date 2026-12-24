import { TabNav } from "@cofob/design-system-react";

const links = [
  { href: "/project/", label: "Overview", current: true },
  { href: "/project/issues/", label: "Issues" },
  { href: "/project/settings/", label: "Settings" },
];

export function TabNavExample() {
  return <TabNav label="Project" links={links} />;
}
