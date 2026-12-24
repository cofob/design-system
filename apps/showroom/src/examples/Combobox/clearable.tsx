import { Combobox } from "@cofob/design-system-react";

const sizes = [
  { value: "s", label: "Small" },
  { value: "m", label: "Medium" },
  { value: "l", label: "Large" },
];

export function ComboboxClearableExample() {
  return <Combobox label="Size" options={sizes} defaultValue="m" clearable />;
}
