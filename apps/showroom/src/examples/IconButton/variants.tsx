import { IconButton, Inline } from "@cofob/design-system-react";
import { Pencil, Plus, Share2, Trash2 } from "lucide-react";

export function IconButtonVariantsExample() {
  return (
    <Inline gap="sm">
      <IconButton label="Add" icon={Plus} variant="primary" />
      <IconButton label="Edit" icon={Pencil} />
      <IconButton label="Share" icon={Share2} variant="ghost" />
      <IconButton label="Delete" icon={Trash2} variant="danger" />
    </Inline>
  );
}
