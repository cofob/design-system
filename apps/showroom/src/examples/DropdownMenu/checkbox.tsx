import { useState } from "react";
import { DropdownMenu, Stack, Text } from "@cofob/design-system-react";

const columns = [
  { id: "size", label: "Size" },
  { id: "owner", label: "Owner" },
];

export function DropdownMenuCheckboxExample() {
  const [visible, setVisible] = useState(["size"]);

  return (
    <Stack gap="sm" align="center">
      <Text>Visible columns: {visible.join(", ") || "none"}</Text>
      <DropdownMenu
        trigger="Columns"
        items={columns.map((column) => ({
          ...column,
          type: "checkbox",
          checked: visible.includes(column.id),
          keepOpen: true,
        }))}
        onSelect={({ id }) =>
          setVisible((current) =>
            current.includes(id) ? current.filter((column) => column !== id) : [...current, id],
          )
        }
      />
    </Stack>
  );
}
