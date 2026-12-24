import { useState } from "react";
import { CheckboxGroup, Stack, Text } from "@cofob/design-system-react";

const columns = [
  { value: "author", label: "Author" },
  { value: "date", label: "Date" },
  { value: "size", label: "Size" },
];

export function CheckboxGroupControlledExample() {
  const [visible, setVisible] = useState(["author", "date"]);

  return (
    <Stack gap="sm">
      <CheckboxGroup
        name="columns"
        label="Columns"
        options={columns}
        value={visible}
        onValueChange={setVisible}
      />
      <Text>Visible: {visible.join(", ") || "none"}</Text>
    </Stack>
  );
}
