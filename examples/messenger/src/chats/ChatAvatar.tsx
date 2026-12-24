import { Avatar, type AvatarProps } from "@cofob/design-system-react";
import { ME, people } from "../data/people";
import { getUrl } from "../store/files";
import type { Chat } from "../types";

/** A picture or the first letters. A person who is online has a dot. */
export function ChatAvatar({ chat, size }: { chat: Chat; size?: AvatarProps["size"] }) {
  const online = chat.kind === "person" && people[chat.members[0]?.id ?? ""]?.online;
  return (
    <Avatar
      name={chat.title}
      alt=""
      size={size}
      image={chat.image ? { src: getUrl(chat.image)!, alt: "" } : undefined}
      badge={online}
      badgeLabel="Online"
    />
  );
}

export function PersonAvatar({ id }: { id: string }) {
  const person = people[id];
  return (
    <Avatar
      name={person?.name ?? ""}
      alt=""
      size="sm"
      badge={id !== ME && person?.online}
      badgeLabel="Online"
    />
  );
}
