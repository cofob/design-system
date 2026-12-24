import { ButtonGroup, IconButton } from "@cofob/design-system-react";
import { Copy, Trash2 } from "lucide-react";

export function IconButtonTooltipExample() {
  return (
    <ButtonGroup label="Selected objects">
      <IconButton label="Duplicate" icon={Copy} tooltip shortcut="mod+d" />
      <IconButton label="Delete" icon={Trash2} tooltip="bottom" shortcut="Delete" />
    </ButtonGroup>
  );
}
