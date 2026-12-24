import { Combobox } from "@cofob/design-system-react";

const regions = [
  { value: "eu", label: "Europe" },
  { value: "us", label: "North America" },
];

export function ComboboxDisabledExample() {
  return <Combobox label="Region" options={regions} defaultValue="eu" disabled />;
}
