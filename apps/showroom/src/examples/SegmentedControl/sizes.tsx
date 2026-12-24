import { SegmentedControl, Stack } from "@cofob/design-system-react";

const periods = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
];

export function SegmentedControlSizesExample() {
  return (
    <Stack>
      <SegmentedControl label="Small" size="sm" options={periods} defaultValue="day" />
      <SegmentedControl label="Medium" size="md" options={periods} defaultValue="day" />
      <SegmentedControl label="Large" size="lg" options={periods} defaultValue="day" />
    </Stack>
  );
}
