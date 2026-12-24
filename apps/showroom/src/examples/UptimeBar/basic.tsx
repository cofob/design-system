import { UptimeBar } from "@cofob/design-system-react";
import type { UptimePeriod } from "@cofob/design-system-react";

const week: UptimePeriod[] = [
  { label: "Monday", status: "Operational", tone: "success" },
  { label: "Tuesday", status: "Operational", tone: "success" },
  { label: "Wednesday", status: "Degraded", tone: "warning" },
  { label: "Thursday", status: "Operational", tone: "success" },
  { label: "Friday", status: "Down", tone: "danger" },
  { label: "Saturday", status: "Operational", tone: "success" },
  { label: "Sunday", status: "Operational", tone: "success" },
];

export function UptimeBarBasicExample() {
  return <UptimeBar label="API" periods={week} />;
}
