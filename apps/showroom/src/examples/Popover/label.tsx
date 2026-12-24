import { Popover } from "@cofob/design-system-react";

export function PopoverLabelExample() {
  return (
    <Popover trigger={2} triggerLabel="Show 2 warnings">
      Two links do not work.
    </Popover>
  );
}
