import { SearchField } from "@cofob/design-system-react";

export function SearchFieldErrorExample() {
  return (
    <SearchField
      label="Search logs"
      name="logs"
      defaultValue="status:"
      error="Enter a value after the colon."
    />
  );
}
