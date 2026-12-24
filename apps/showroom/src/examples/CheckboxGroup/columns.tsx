import { CheckboxGroup } from "@cofob/design-system-react";

const regions = [
  { value: "amsterdam", label: "Amsterdam" },
  { value: "frankfurt", label: "Frankfurt" },
  { value: "helsinki", label: "Helsinki" },
  { value: "singapore", label: "Singapore" },
  { value: "sydney", label: "Sydney" },
  { value: "tokyo", label: "Tokyo" },
];

export function CheckboxGroupColumnsExample() {
  return <CheckboxGroup name="regions" label="Regions" minColumnWidth="8rem" options={regions} />;
}
