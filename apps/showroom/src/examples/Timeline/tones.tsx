import { Timeline } from "@cofob/design-system-react";
import type { TimelineItem } from "@cofob/design-system-react";

const events: TimelineItem[] = [
  { id: "created", title: "Incident created" },
  { id: "assigned", title: "Assigned to Alex", tone: "accent" },
  { id: "found", title: "Cause found", tone: "info" },
  { id: "slow", title: "Slow responses", tone: "warning" },
  { id: "down", title: "Service down", tone: "danger" },
  { id: "resolved", title: "Resolved", tone: "success" },
];

export function TimelineTonesExample() {
  return <Timeline aria-label="Incident" items={events} />;
}
