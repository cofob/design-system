import { useState } from "react";
import {
  Card,
  ContextMenu,
  getContextMenuPosition,
  Stack,
  Text,
  type MenuPosition,
} from "@cofob/design-system-react";

const actions = [
  { id: "add", label: "Add a pin" },
  { id: "center", label: "Center the map" },
];

export function ContextMenuPositionExample() {
  const [position, setPosition] = useState<MenuPosition | null>(null);

  return (
    <Stack gap="sm" style={{ inlineSize: "100%" }}>
      <Text>{position ? "Open" : "Closed"}</Text>
      <Card
        role="group"
        aria-label="Map"
        tabIndex={0}
        style={{ blockSize: "12rem" }}
        onContextMenu={(event) => {
          event.preventDefault();
          setPosition(getContextMenuPosition(event.nativeEvent));
        }}
      />
      <ContextMenu label="Map actions" items={actions} position={position} onPositionChange={setPosition} />
    </Stack>
  );
}
