import { Popover } from "@cofob/design-system-react";

export function PopoverDefaultOpenExample() {
  return (
    <Popover trigger="Search" placement="right" defaultOpen>
      Search now includes archived notes.
    </Popover>
  );
}
