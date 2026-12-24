import { Listbox } from "@cofob/design-system-react";

export function ListboxExample() {
  return (
    <Listbox
      label="Region"
      defaultValue={["frankfurt"]}
      items={[
        { id: "frankfurt", label: "Frankfurt" },
        { id: "paris", label: "Paris" },
        { id: "tokyo", label: "Tokyo" },
      ]}
    />
  );
}
