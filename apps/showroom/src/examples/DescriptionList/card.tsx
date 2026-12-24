import { Badge, Card, DescriptionList } from "@cofob/design-system-react";

const details = [
  { term: "Plan", description: <Badge tone="accent">Pro</Badge> },
  { term: "Renews", description: "1 August" },
  { term: "Price", description: "€12 per month" },
];

export function DescriptionListCardExample() {
  return (
    <Card>
      <DescriptionList items={details} layout="side-by-side" divided />
    </Card>
  );
}
