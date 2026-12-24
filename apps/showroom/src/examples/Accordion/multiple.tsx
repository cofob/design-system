import { Accordion } from "@cofob/design-system-react";

const changes = [
  { id: "added", heading: "Added", content: "Search in archived notes." },
  { id: "fixed", heading: "Fixed", content: "Focus order in the editor." },
  { id: "removed", heading: "Removed", content: "The old import page." },
];

export function AccordionMultipleExample() {
  return <Accordion items={changes} defaultValue={["added", "fixed"]} multiple />;
}
