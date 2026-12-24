import { Timeline } from "@cofob/design-system-react";
import type { TimelineItem } from "@cofob/design-system-react";
import { Package, Truck } from "lucide-react";

const events: TimelineItem[] = [
  { id: "packed", title: "Packed", marker: <Package /> },
  { id: "sent", title: "Sent", marker: <Truck />, tone: "success", toneLabel: "Current step" },
  { id: "delivered", title: "Delivery", marker: "3" },
];

export function TimelineMarkersExample() {
  return <Timeline aria-label="Order" items={events} />;
}
