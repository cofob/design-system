import { SearchField } from "@cofob/design-system-react";

export function SearchFieldPlaceholderExample() {
  return (
    <SearchField
      label="Search orders"
      name="orders"
      placeholder="Number or customer"
      clearLabel="Clear order search"
      defaultValue="Mira"
      hint="Press Escape to clear."
    />
  );
}
