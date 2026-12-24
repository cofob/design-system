import { IconButton, Popover } from "@cofob/design-system-react";
import { Info } from "lucide-react";

export function PopoverTriggerExample() {
  return (
    <Popover trigger={<IconButton label="About drafts" icon={Info} />}>Only you can see drafts.</Popover>
  );
}
