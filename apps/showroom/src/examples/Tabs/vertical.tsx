import { Tabs } from "@cofob/design-system-react";

const sections = [
  { id: "profile", label: "Profile", content: "Your name and photo." },
  { id: "security", label: "Security", content: "Your password and sessions." },
];

export function TabsVerticalExample() {
  return <Tabs label="Settings" items={sections} orientation="vertical" />;
}
