import { Tabs } from "@cofob/design-system-react";

const reports = [
  { id: "traffic", label: "Traffic", content: "8,400 requests." },
  { id: "errors", label: "Errors", content: "12 failed requests." },
];

export function TabsManualExample() {
  // Arrow keys move the focus. Enter or Space selects the tab.
  return <Tabs label="Reports" items={reports} activation="manual" />;
}
