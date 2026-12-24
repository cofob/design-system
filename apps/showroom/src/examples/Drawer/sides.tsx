import { Drawer, Inline, Text } from "@cofob/design-system-react";

export function DrawerSidesExample() {
  return (
    <Inline gap="sm">
      <Drawer trigger="Left" title="Left drawer" side="left">
        <Text>Opens from the left.</Text>
      </Drawer>
      <Drawer trigger="Top" title="Top drawer" side="top">
        <Text>Opens from the top.</Text>
      </Drawer>
      <Drawer trigger="Bottom" title="Bottom drawer" side="bottom">
        <Text>Opens from the bottom.</Text>
      </Drawer>
    </Inline>
  );
}
