import { DescriptionList } from "@cofob/design-system-react";

const details = [
  { term: "Status", description: "Deployed" },
  { term: "Branch", description: "main" },
];

export function DescriptionListExample() {
  return <DescriptionList items={details} />;
}
