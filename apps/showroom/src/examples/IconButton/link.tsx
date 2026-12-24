import { Settings } from "lucide-react";
import { IconButton } from "@cofob/design-system-react";

export function IconButtonLinkExample() {
  return <IconButton href="/settings/" label="Settings" icon={Settings} />;
}
