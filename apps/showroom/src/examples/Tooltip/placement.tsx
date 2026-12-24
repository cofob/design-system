import { Button, Inline, Tooltip } from "@cofob/design-system-react";

export function TooltipPlacementExample() {
  return (
    <Inline gap="sm">
      <Tooltip content="Above the button" placement="top">
        <Button variant="secondary">Top</Button>
      </Tooltip>
      <Tooltip content="After the button" placement="right">
        <Button variant="secondary">Right</Button>
      </Tooltip>
      <Tooltip content="Below the button" placement="bottom">
        <Button variant="secondary">Bottom</Button>
      </Tooltip>
      <Tooltip content="Before the button" placement="left">
        <Button variant="secondary">Left</Button>
      </Tooltip>
    </Inline>
  );
}
