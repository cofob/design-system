import { IconButton, Tooltip } from "@cofob/design-system-react";
import { Archive } from "lucide-react";

export function TooltipExample() {
  return (
    <Tooltip content="Archived notes stay searchable">
      <IconButton label="Archive note" icon={Archive} />
    </Tooltip>
  );
}
