import { useState } from "react";
import { Stack, Text, Tree } from "@cofob/design-system-react";

export function TreeOpenExample() {
  const [event, setEvent] = useState("No event");

  return (
    <Stack gap="sm">
      <Tree
        label="Scene"
        typeahead={false}
        onOpen={(id) => setEvent(`Open ${id}`)}
        onItemContextMenu={(id, mouseEvent) => {
          mouseEvent.preventDefault();
          setEvent(`Menu of ${id}`);
        }}
        items={[
          { id: "camera", label: "Camera" },
          { id: "lamp", label: "Lamp", children: [{ id: "bulb", label: "Bulb" }] },
        ]}
      />
      <Text>{event}</Text>
    </Stack>
  );
}
