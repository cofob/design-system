import { Select, Stack } from "@cofob/design-system-react";

export function SelectSizesExample() {
  return (
    <Stack>
      <Select size="sm" label="Small" name="small">
        <option>10 rows</option>
      </Select>
      <Select size="md" label="Medium" name="medium">
        <option>10 rows</option>
      </Select>
      <Select size="lg" label="Large" name="large">
        <option>10 rows</option>
      </Select>
    </Stack>
  );
}
