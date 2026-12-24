import { useState } from "react";
import { Button, Drawer, Stack, Text } from "@cofob/design-system-react";

export function DrawerControlledExample() {
  const [open, setOpen] = useState(false);
  const [views, setViews] = useState(0);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) setViews(views + 1);
  }

  return (
    <Stack gap="sm" align="center">
      <Text>Opened: {views}</Text>
      <Drawer
        open={open}
        onOpenChange={changeOpen}
        trigger="Open cart"
        title="Cart"
        footer={<Button onClick={() => changeOpen(false)}>Continue shopping</Button>}
      >
        <Text>The cart is empty.</Text>
      </Drawer>
    </Stack>
  );
}
