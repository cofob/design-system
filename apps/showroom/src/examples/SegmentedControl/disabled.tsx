import { SegmentedControl, Stack } from "@cofob/design-system-react";

const plans = [
  { value: "free", label: "Free" },
  { value: "team", label: "Team" },
];
const regions = [
  { value: "eu", label: "Europe" },
  { value: "us", label: "America" },
  { value: "ap", label: "Asia", disabled: true },
];

export function SegmentedControlDisabledExample() {
  return (
    <Stack>
      <SegmentedControl label="Plan" options={plans} defaultValue="team" disabled />
      <SegmentedControl label="Region" options={regions} defaultValue="eu" />
    </Stack>
  );
}
