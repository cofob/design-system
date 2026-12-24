import { DescriptionList } from "@cofob/design-system-react";

const details = [
  { term: "Started", description: "19 July, 09:00" },
  { term: "Duration", description: "42 seconds" },
];

export function DescriptionListDividedExample() {
  return <DescriptionList items={details} divided />;
}
