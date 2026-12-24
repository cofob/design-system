import { useState } from "react";
import { DropdownMenu, Stack, Text } from "@cofob/design-system-react";

const densities = [
  { id: "compact", label: "Compact" },
  { id: "comfortable", label: "Comfortable" },
];

export function DropdownMenuRadioExample() {
  const [density, setDensity] = useState("compact");

  return (
    <Stack gap="sm" align="center">
      <Text>Density: {density}</Text>
      <DropdownMenu
        trigger="View"
        items={[
          {
            id: "density",
            label: "Density",
            items: densities.map((item) => ({ ...item, type: "radio", checked: item.id === density })),
          },
        ]}
        onSelect={(item) => setDensity(item.id)}
      />
    </Stack>
  );
}
