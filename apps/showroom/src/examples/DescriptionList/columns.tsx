import { DescriptionList } from "@cofob/design-system-react";

const details = [
  { term: "Status", description: "Deployed" },
  { term: "Branch", description: "main" },
  { term: "Region", description: "Frankfurt" },
  { term: "Duration", description: "42 s" },
];

export function DescriptionListColumnsExample() {
  return <DescriptionList items={details} minColumnWidth="8rem" />;
}
