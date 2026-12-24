import { ButtonGroup, IconButton } from "@cofob/design-system-react";
import { Minus, Plus } from "lucide-react";

export function ButtonGroupVerticalExample() {
  return (
    <ButtonGroup label="Zoom" orientation="vertical" attached>
      <IconButton label="Zoom in" icon={Plus} />
      <IconButton label="Zoom out" icon={Minus} />
    </ButtonGroup>
  );
}
