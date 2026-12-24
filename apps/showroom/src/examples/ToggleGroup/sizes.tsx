import { Stack, ToggleGroup } from "@cofob/design-system-react";

const items = [
  { value: "size", label: "Size" },
  { value: "date", label: "Date" },
];

export function ToggleGroupSizesExample() {
  return (
    <Stack gap="sm" align="start">
      <ToggleGroup label="Extra small columns" size="xs" defaultValue={["size"]} items={items} />
      <ToggleGroup label="Small columns" size="sm" defaultValue={["size"]} items={items} />
      <ToggleGroup label="Medium columns" defaultValue={["size"]} items={items} />
      <ToggleGroup label="Large columns" size="lg" defaultValue={["size"]} items={items} />
    </Stack>
  );
}
