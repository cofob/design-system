import { IconButton, Inline } from "@cofob/design-system-react";
import { Check, X } from "lucide-react";

export function IconButtonTonesExample() {
  return (
    <Inline gap="sm">
      <IconButton label="Approve" icon={Check} tone="success" />
      <IconButton label="Reject" icon={X} tone="danger" />
    </Inline>
  );
}
