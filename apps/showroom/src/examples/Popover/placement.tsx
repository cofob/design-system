import { Inline, Popover } from "@cofob/design-system-react";

export function PopoverPlacementExample() {
  return (
    <Inline gap="sm">
      <Popover trigger="Top" placement="top">
        Above the button
      </Popover>
      <Popover trigger="Right" placement="right">
        After the button
      </Popover>
      <Popover trigger="Bottom" placement="bottom">
        Below the button
      </Popover>
      <Popover trigger="Left" placement="left">
        Before the button
      </Popover>
    </Inline>
  );
}
