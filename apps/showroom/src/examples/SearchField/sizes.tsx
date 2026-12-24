import { SearchField, Stack } from "@cofob/design-system-react";

export function SearchFieldSizesExample() {
  return (
    <Stack>
      <SearchField size="sm" label="Small" name="small" />
      <SearchField size="md" label="Medium" name="medium" />
      <SearchField size="lg" label="Large" name="large" />
    </Stack>
  );
}
