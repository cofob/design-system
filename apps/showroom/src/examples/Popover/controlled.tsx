import { useState } from "react";
import { Button, Popover, Stack, Text } from "@cofob/design-system-react";

export function PopoverControlledExample() {
  const [open, setOpen] = useState(false);
  return (
    <Stack gap="sm" align="center">
      <Text>{open ? "Open" : "Closed"}</Text>
      <Popover open={open} onOpenChange={setOpen} trigger="Share">
        <Button onClick={() => setOpen(false)}>Copy link</Button>
      </Popover>
    </Stack>
  );
}
