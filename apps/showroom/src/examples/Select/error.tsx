import { Select } from "@cofob/design-system-react";

const plans = [
  { value: "free", label: "Free" },
  { value: "team", label: "Team" },
];

export function SelectErrorExample() {
  return (
    <Select label="Plan" name="plan" options={plans} error="This plan does not include private notes." />
  );
}
