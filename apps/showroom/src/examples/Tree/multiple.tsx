import { useState } from "react";
import { Stack, Text, Tree } from "@cofob/design-system-react";

export function TreeMultipleExample() {
  const [value, setValue] = useState<readonly string[]>(["invoices", "travel"]);

  return (
    <Stack gap="sm">
      <Tree
        label="Folders"
        multiple
        value={value}
        onValueChange={setValue}
        defaultExpanded={["inbox"]}
        items={[
          {
            id: "inbox",
            label: "Inbox",
            children: [
              { id: "invoices", label: "Invoices" },
              { id: "travel", label: "Travel" },
            ],
          },
          { id: "drafts", label: "Drafts" },
          { id: "sent", label: "Sent" },
        ]}
      />
      <Text>Selected: {value.join(", ") || "none"}</Text>
    </Stack>
  );
}
