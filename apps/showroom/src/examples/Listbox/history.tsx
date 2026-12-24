import { useState } from "react";
import { Listbox } from "@cofob/design-system-react";

const steps = [
  { id: "4", label: "Delete lamp", trailing: "14:06" },
  { id: "3", label: "Change color", trailing: "14:05" },
  { id: "2", label: "Add lamp", trailing: "14:02" },
  { id: "1", label: "Open scene", trailing: "14:00" },
];

export function ListboxHistoryExample() {
  const [value, setValue] = useState<readonly string[]>(["2"]);
  const current = steps.findIndex(({ id }) => value.includes(id));

  return (
    <Listbox
      label="History"
      value={value}
      onValueChange={setValue}
      items={steps.map((step, index) => ({ ...step, muted: index < current }))}
    />
  );
}
