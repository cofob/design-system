import { RadioGroup } from "@cofob/design-system-react";

const channels = [
  { value: "stable", label: "Stable" },
  { value: "beta", label: "Beta" },
];

export function RadioGroupDisabledExample() {
  return (
    <RadioGroup name="channel" label="Release channel" defaultValue="stable" options={channels} disabled />
  );
}
