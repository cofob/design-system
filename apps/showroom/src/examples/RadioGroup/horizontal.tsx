import { RadioGroup } from "@cofob/design-system-react";

const units = [
  { value: "metric", label: "Metric" },
  { value: "imperial", label: "Imperial" },
];

export function RadioGroupHorizontalExample() {
  return (
    <RadioGroup name="units" label="Units" orientation="horizontal" defaultValue="metric" options={units} />
  );
}
