import { DescriptionList } from "@cofob/design-system-react";

const lines = [
  { term: "Keyboard", detail: "Aluminum", description: "€189.00" },
  { term: "Keycaps", detail: "Walnut", description: "€95.00" },
  { term: "Shipping", detail: "Express", description: "€14.00" },
  { term: "Total", description: "€298.00", total: true },
];

export function DescriptionListTotalExample() {
  return <DescriptionList items={lines} layout="side-by-side" divided />;
}
