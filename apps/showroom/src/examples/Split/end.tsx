import { Card, DescriptionList, Split } from "@cofob/design-system-react";

const details = [
  { term: "Customer", description: "Anna Berg" },
  { term: "Total", description: "€48" },
];

export function SplitEndExample() {
  return (
    <Split sidePosition="end" sideWidth="16rem" side={<DescriptionList items={details} />}>
      <Card>Two books and a notebook.</Card>
    </Split>
  );
}
