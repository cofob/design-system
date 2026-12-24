import { IconButton, Inline } from "@cofob/design-system-react";
import { Plus } from "lucide-react";

export function IconButtonSizesExample() {
  return (
    <Inline gap="sm">
      <IconButton size="xs" label="Extra small" icon={Plus} />
      <IconButton size="sm" label="Small" icon={Plus} />
      <IconButton size="md" label="Medium" icon={Plus} />
      <IconButton size="lg" label="Large" icon={Plus} />
    </Inline>
  );
}
