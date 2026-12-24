import { useState } from "react";
import { IconButton } from "@cofob/design-system-react";
import { Pin } from "lucide-react";

export function IconButtonToggleExample() {
  const [pinned, setPinned] = useState(false);

  return (
    <IconButton
      label="Pin note"
      icon={Pin}
      variant={pinned ? "primary" : "secondary"}
      aria-pressed={pinned}
      onClick={() => setPinned(!pinned)}
    />
  );
}
