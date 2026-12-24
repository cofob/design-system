import { Drawer, Text } from "@cofob/design-system-react";

export function DrawerExample() {
  return (
    <Drawer trigger="Show history" title="History">
      <Text>Mira changed the title at 09:41.</Text>
    </Drawer>
  );
}
