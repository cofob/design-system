import {
  Button,
  EmptyState,
  Heading,
  IconButton,
  Inline,
  List,
  Popover,
  Stack,
} from "@cofob/design-system-react";
import { Bell } from "lucide-react";
import { useState } from "react";
import { Ago } from "../components/format";
import { Loaded } from "../components/Loaded";
import { href } from "../router";
import { markNotificationsRead } from "../store/incidents";
import { load, useResource, useSettings } from "../store/store";

export function Notifications() {
  const [open, setOpen] = useState(false);
  const resource = useResource("notifications");
  const { notifications: kinds } = useSettings();
  const select = (items = resource.data ?? []) =>
    items.filter(({ kind }) => kinds.includes(kind)).sort((a, b) => b.createdAt - a.createdAt);
  const unread = select().filter(({ read }) => !read);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      aria-label="Notifications"
      trigger={
        <IconButton
          label="Notifications"
          icon={Bell}
          variant="ghost"
          badge={unread.length}
          badgeLabel={`${unread.length} unread`}
        />
      }
    >
      <Stack>
        <Inline justify="between">
          <Heading level={2} size="sm">
            Notifications
          </Heading>
          <Button
            variant="ghost"
            size="sm"
            disabled={unread.length === 0}
            onClick={() => markNotificationsRead(unread.map(({ id }) => id))}
          >
            Mark all as read
          </Button>
        </Inline>
        <Loaded name="notifications" resource={resource} onRetry={() => void load("notifications")}>
          {(data) => {
            const items = select(data);
            if (items.length === 0) return <EmptyState title="No notifications" />;
            return (
              <List
                variant="divided"
                onClick={(event) => {
                  if ((event.target as Element).closest("a")) setOpen(false);
                }}
                items={items.slice(0, 6).map(({ id, title, path, createdAt, read }) => ({
                  id,
                  title,
                  description: (
                    <>
                      <Ago value={createdAt} />
                      {!read && ", unread"}
                    </>
                  ),
                  href: href(path),
                }))}
              />
            );
          }}
        </Loaded>
      </Stack>
    </Popover>
  );
}
