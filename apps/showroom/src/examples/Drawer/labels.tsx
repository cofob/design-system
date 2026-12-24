import { Drawer, Text } from "@cofob/design-system-react";

export function DrawerLabelsExample() {
  return (
    <Drawer trigger={5} triggerLabel="Open 5 messages" title="Messages" closeLabel="Close messages">
      <Text>Five messages are new.</Text>
    </Drawer>
  );
}
