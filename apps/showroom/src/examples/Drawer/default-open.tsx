import { Drawer, Text } from "@cofob/design-system-react";

export function DrawerDefaultOpenExample() {
  return (
    <Drawer defaultOpen title="What is new">
      <Text>You can now search archived notes.</Text>
    </Drawer>
  );
}
