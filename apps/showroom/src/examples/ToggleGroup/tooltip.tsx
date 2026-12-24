import { Move, RotateCw } from "lucide-react";
import { ToggleGroup } from "@cofob/design-system-react";

export function ToggleGroupTooltipExample() {
  return (
    <ToggleGroup
      label="Tool"
      iconOnly
      tooltip="bottom"
      defaultValue={["move"]}
      items={[
        { value: "move", label: "Move", icon: <Move />, shortcut: "W" },
        { value: "rotate", label: "Rotate", icon: <RotateCw />, shortcut: "E" },
      ]}
    />
  );
}
