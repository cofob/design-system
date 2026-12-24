import { useState } from "react";
import { Combobox, Stack, Text } from "@cofob/design-system-react";

const reviewers = [
  { value: "ada", label: "Ada" },
  { value: "grace", label: "Grace" },
  { value: "linus", label: "Linus" },
];

export function ComboboxMultipleControlledExample() {
  const [selected, setSelected] = useState(["ada"]);

  return (
    <Stack gap="sm">
      <Combobox label="Reviewers" options={reviewers} value={selected} onValueChange={setSelected} multiple />
      <Text>Selected: {selected.length}</Text>
    </Stack>
  );
}
