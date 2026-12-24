import { useState } from "react";
import { Button, Disclosure, Stack } from "@cofob/design-system-react";

export function DisclosureControlledExample() {
  const [open, setOpen] = useState(false);
  return (
    <Stack align="start">
      <Button variant="secondary" onClick={() => setOpen(!open)}>
        {open ? "Hide log" : "Show log"}
      </Button>
      <Disclosure heading="Build log" open={open} onOpenChange={setOpen}>
        Built 42 pages in 3 seconds.
      </Disclosure>
    </Stack>
  );
}
