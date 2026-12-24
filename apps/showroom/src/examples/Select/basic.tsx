import { Select } from "@cofob/design-system-react";

const regions = [
  { value: "eu", label: "Europe" },
  { value: "us", label: "North America" },
  { value: "ap", label: "Asia Pacific" },
];

export function SelectExample() {
  return <Select label="Region" name="region" defaultValue="eu" options={regions} />;
}
