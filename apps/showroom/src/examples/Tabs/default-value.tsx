import { Tabs } from "@cofob/design-system-react";

const plans = [
  { id: "month", label: "Monthly", content: "12 EUR each month." },
  { id: "year", label: "Yearly", content: "120 EUR each year." },
  { id: "team", label: "Team", content: "Not available yet.", disabled: true },
];

export function TabsDefaultValueExample() {
  return <Tabs label="Billing" items={plans} defaultValue="year" />;
}
