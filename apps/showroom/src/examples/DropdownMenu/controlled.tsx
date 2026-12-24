import { useState } from "react";
import { DropdownMenu, Stack, Text } from "@cofob/design-system-react";

const orders = [
  { id: "newest", label: "Newest" },
  { id: "oldest", label: "Oldest" },
];

export function DropdownMenuControlledExample() {
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState("newest");
  return (
    <Stack gap="sm" align="center">
      <Text>
        {open ? "Open" : "Closed"}, selected: {order}
      </Text>
      <DropdownMenu
        open={open}
        onOpenChange={setOpen}
        trigger="Sort"
        items={orders}
        onSelect={(item) => setOrder(item.id)}
      />
    </Stack>
  );
}
