import {
  Badge,
  ContextMenu,
  DropdownMenu,
  EmptyState,
  IconButton,
  Listbox,
  Panel,
  SearchField,
  Tabs,
  VisuallyHidden,
  type ListboxItem,
} from "@cofob/design-system-react";
import {
  AtSign,
  BellOff,
  Check,
  CheckCheck,
  CircleAlert,
  Clock,
  Pin,
  Settings,
  SquarePen,
} from "lucide-react";
import { useMemo, useRef, useState, type SyntheticEvent } from "react";
import { ME } from "../data/people";
import { formatTime, summarizeInChat } from "../format";
import { openChat } from "../store/route";
import { getUnread, isEmpty, isUnread, sortChats, typingNames } from "../store/selectors";
import { useApp } from "../store/store";
import { openDialog } from "../store/ui";
import type { Chat, Message, State } from "../types";
import { ChatAvatar } from "./ChatAvatar";
import { chatMenu, findChat, useChatMenuAction } from "./chat-menu";
import { SearchResults } from "./SearchResults";

const statuses = {
  sending: [Clock, "Sending"],
  sent: [Check, "Sent"],
  read: [CheckCheck, "Read"],
  failed: [CircleAlert, "Not sent"],
} as const;

function Status({ message }: { message: Message | undefined }) {
  if (message?.author !== ME || !message.status) return null;
  const [Icon, label] = statuses[message.status];
  return (
    <>
      <Icon className="cf-icon" aria-hidden="true" />
      <VisuallyHidden>{label}, </VisuallyHidden>
    </>
  );
}

function describe(state: State, chat: Chat, message: Message | undefined, selected: boolean) {
  const typing = typingNames(state.typing[chat.id]);
  if (typing.length > 0) return chat.kind === "group" ? `${typing.join(", ")}: typing…` : "typing…";
  if (chat.draft && !selected) return `Draft: ${chat.draft}`;
  return message ? summarizeInChat(chat, message) : "No messages";
}

function toItem(state: State, chat: Chat, selected: boolean): ListboxItem {
  const message = state.messages[chat.id]?.at(-1);
  const { count, mention } = getUnread(chat, state.messages[chat.id]);
  return {
    id: chat.id,
    label: chat.title,
    leading: <ChatAvatar chat={chat} />,
    description: describe(state, chat, message, selected),
    meta: message ? (
      <>
        <Status message={message} />
        {formatTime(message.time)}
      </>
    ) : (
      ""
    ),
    trailing: (
      <>
        {mention && <AtSign className="cf-icon" role="img" aria-label="Mentions you" />}
        {chat.muted && <BellOff className="cf-icon" role="img" aria-label="Muted" />}
        {count > 0 || chat.markedUnread ? (
          <Badge tone={chat.muted ? "neutral" : "accent"} variant="solid" size="sm">
            {count || "•"} <VisuallyHidden>{count === 1 ? "new message" : "new messages"}</VisuallyHidden>
          </Badge>
        ) : (
          chat.pinned && <Pin className="cf-icon" role="img" aria-label="Pinned" />
        )}
      </>
    ),
  };
}

/** The list of one folder. All rows have one menu. */
function Chats({ chats, current, label }: { chats: readonly Chat[]; current: string | null; label: string }) {
  const state = useApp((value) => value);
  const [menuChat, setMenuChat] = useState<string>();
  const runAction = useChatMenuAction();
  const list = useRef<HTMLUListElement>(null);
  const chat = findChat(menuChat);
  const rowId = (event: SyntheticEvent) =>
    (event.target as Element).closest<HTMLElement>("[data-value]")?.dataset.value;
  return (
    <Panel padding="none">
      {chats.length === 0 && <EmptyState title="No chats" />}
      <ContextMenu
        label={chat ? `Menu of ${chat.title}` : "Chat"}
        items={chat ? chatMenu(state, chat) : []}
        onSelect={({ id }) => chat && runAction(chat, id)}
      >
        <Listbox
          ref={list}
          label={label}
          items={chats.map((item) => toItem(state, item, item.id === current))}
          value={current ? [current] : []}
          onContextMenuCapture={(event) => setMenuChat(rowId(event))}
          onFocusCapture={(event) => setMenuChat(rowId(event))}
          onClick={(event) => {
            const id = rowId(event);
            if (id) openChat(id);
          }}
          onOpen={openChat}
        />
      </ContextMenu>
    </Panel>
  );
}

export function ChatList({ current }: { current: string | null }) {
  const state = useApp((value) => value);
  const [folder, setFolder] = useState("all");
  const [query, setQuery] = useState("");
  const { chats, messages, folders } = state;
  const sorted = useMemo(
    () => sortChats(state).filter((chat) => !isEmpty(state, chat) || chat.id === current),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Typing and settings do not change the order.
    [chats, messages, current],
  );
  const open = sorted.filter((chat) => !chat.archived);
  const lists = [
    { id: "all", label: "All", chats: open },
    {
      id: "unread",
      label: "Unread",
      chats: open.filter((chat) => isUnread(state, chat) || chat.id === current),
    },
    ...folders.map(({ id, name, chats: ids }) => ({
      id,
      label: name,
      chats: open.filter((chat) => ids.includes(chat.id)),
    })),
    { id: "archive", label: "Archive", chats: sorted.filter((chat) => chat.archived) },
  ];
  const active = lists.some(({ id }) => id === folder) ? folder : "all";
  return (
    <Panel
      aria-label="Chats"
      padding="none"
      scrollable={Boolean(query)}
      toolbar={
        <SearchField
          id="search"
          aria-label="Search"
          placeholder="Search"
          size="sm"
          value={query}
          onValueChange={setQuery}
        />
      }
      actions={
        <>
          <DropdownMenu
            trigger={<IconButton icon={SquarePen} label="New" size="sm" variant="ghost" />}
            items={[
              { id: "chat", label: "New chat" },
              { id: "group", label: "New group" },
            ]}
            onSelect={({ id }) => openDialog({ name: id as "chat" | "group" })}
          />
          <IconButton
            icon={Settings}
            label="Settings"
            size="sm"
            variant="ghost"
            onClick={() => openDialog({ name: "settings" })}
          />
        </>
      }
    >
      {query.trim() ? (
        <SearchResults query={query.trim()} />
      ) : (
        <Tabs
          label="Folders"
          fullHeight
          value={active}
          onValueChange={setFolder}
          items={lists.map(({ id, label, chats: list }) => ({
            id,
            label,
            content: id === active && <Chats chats={list} current={current} label={`${label} chats`} />,
          }))}
        />
      )}
    </Panel>
  );
}
