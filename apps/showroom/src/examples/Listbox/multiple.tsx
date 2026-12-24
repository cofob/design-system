import { useState } from "react";
import { Listbox, Stack, Text } from "@cofob/design-system-react";

export function ListboxMultipleExample() {
  const [value, setValue] = useState<readonly string[]>(["mira"]);

  return (
    <Stack gap="sm">
      <Listbox
        label="Reviewers"
        multiple
        value={value}
        onValueChange={setValue}
        items={[
          { id: "mira", label: "Mira" },
          { id: "noor", label: "Noor" },
          { id: "sam", label: "Sam", disabled: true },
          { id: "tariq", label: "Tariq" },
        ]}
      />
      <Text>Selected: {value.join(", ") || "none"}</Text>
    </Stack>
  );
}
