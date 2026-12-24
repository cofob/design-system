import { useState } from "react";
import { Listbox, Stack, Text } from "@cofob/design-system-react";

export function ListboxOpenExample() {
  const [opened, setOpened] = useState("none");

  return (
    <Stack gap="sm">
      <Listbox
        label="Reports"
        typeahead={false}
        onOpen={setOpened}
        items={[
          { id: "january", label: "January" },
          { id: "february", label: "February" },
        ]}
      />
      <Text>Opened: {opened}</Text>
    </Stack>
  );
}
