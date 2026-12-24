import { IconButton, Inline } from "@cofob/design-system-react";
import { Bell, Inbox, MessageSquare } from "lucide-react";

export function IconButtonBadgeExample() {
  return (
    <Inline gap="md">
      <IconButton label="Notifications" icon={Bell} badge={3} />
      <IconButton label="Inbox" icon={Inbox} badge={120} badgeLabel="120 unread" />
      <IconButton label="Messages" icon={MessageSquare} badge />
    </Inline>
  );
}
