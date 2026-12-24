import { showChatMessage } from "@cofob/design-system-css";
import {
  ChatThread,
  ContextMenu,
  EmptyState,
  IconButton,
  type ChatMessage,
  type MenuPosition,
} from "@cofob/design-system-react";
import { EllipsisVertical } from "lucide-react";
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { ME } from "../data/people";
import { authorName, getDateLabels, locale, timeZone } from "../format";
import { retryMessage } from "../store/actions";
import { getUrl } from "../store/files";
import { typingNames } from "../store/selectors";
import type { Chat, Message } from "../types";
import { isLargeEmoji, MessageBody } from "./MessageBody";
import { messageMenu } from "./message-menu";

/** Messages in the page. The thread asks for more near its start and its end. */
const PAGE = 60;
const MAX = 240;

const isPlain = (message: Message) =>
  !message.replyTo && !message.forwardedFrom && (Boolean(message.sticker) || isLargeEmoji(message));

function toChatMessage(chat: Chat, message: Message, showStatus: boolean): ChatMessage {
  const own = message.author === ME;
  return {
    id: message.id,
    author: authorName(chat, message),
    own,
    dateTime: new Date(message.time).toISOString(),
    body: message.event ? message.text : <MessageBody chat={chat} message={message} />,
    ...(message.event && { variant: "event" as const }),
    ...(isPlain(message) && { variant: "plain" as const }),
    ...(message.edited && { edited: true }),
    ...(message.author === "channel" && chat.image && { avatar: { src: getUrl(chat.image)!, alt: "" } }),
    ...(own && showStatus && message.status && { status: message.status }),
  };
}

const cache = new WeakMap<Message, { title: string; status: boolean; result: ChatMessage }>();

/** Only a changed message gets a new object, so React skips the others. */
function getChatMessage(chat: Chat, message: Message, status: boolean): ChatMessage {
  const known = cache.get(message);
  if (known?.status === status && known.title === chat.title) return known.result;
  const result = toChatMessage(chat, message, status);
  cache.set(message, { title: chat.title, status, result });
  return result;
}

export interface ThreadProps {
  chat: Chat;
  messages: readonly Message[];
  typing: readonly string[] | undefined;
  /** First new message when the chat was opened. */
  unreadFrom: string | undefined;
  /** Message to show. A new object shows the same message again. */
  target: { id: string } | null;
  /** Leaves the focus in the search. */
  keepFocus: boolean;
  selected: readonly string[] | null;
  onSelectedChange: (ids: string[]) => void;
  onAction: (message: Message, action: string) => void;
}

export function Thread({
  chat,
  messages,
  typing,
  unreadFrom,
  target,
  keepFocus,
  selected,
  onSelectedChange,
  onAction,
}: ThreadProps) {
  const thread = useRef<HTMLOListElement>(null);
  /** The window. Without an end it follows the last message. */
  const [range, setRange] = useState<{ from: number; to?: number }>(() => {
    const first = target?.id ?? unreadFrom;
    const index = first ? messages.findIndex(({ id }) => id === first) : -1;
    return index >= 0 && index < messages.length - PAGE
      ? { from: Math.max(0, index - PAGE), to: index + PAGE }
      : { from: Math.max(0, messages.length - PAGE) };
  });
  const [menu, setMenu] = useState<{ id: string; position: MenuPosition | null } | null>(null);
  const to = Math.min(range.to ?? messages.length, messages.length);
  const from = Math.min(range.from, Math.max(0, to - 1));

  const lastOwn = messages.findLast(({ author, event }) => author === ME && !event);
  const shown = useMemo(
    () =>
      messages
        .slice(from, to)
        .map((message) =>
          getChatMessage(
            chat,
            message,
            message === lastOwn || message.status === "sending" || message.status === "failed",
          ),
        ),
    [chat, messages, from, to, lastOwn],
  );

  const [lastTarget, setLastTarget] = useState(target);
  if (target !== lastTarget) {
    setLastTarget(target);
    const index = target ? messages.findIndex(({ id }) => id === target.id) : -1;
    if (index >= 0 && (index < from || index >= to))
      setRange({ from: Math.max(0, index - PAGE / 2), to: index + PAGE / 2 });
  }
  const showTarget = useEffectEvent(() => {
    const active = document.activeElement;
    if (!target || !thread.current) return;
    showChatMessage(thread.current, target.id);
    if (keepFocus && active instanceof HTMLElement) active.focus({ preventScroll: true });
  });
  useEffect(() => showTarget(), [target]);

  // The menu button of the message goes away, so the focus needs a new place.
  const selecting = selected !== null;
  const firstSelected = selected?.[0];
  const moveFocus = useEffectEvent(() => {
    const list = thread.current;
    if (!selecting) list?.focus({ preventScroll: true });
    else
      list
        ?.querySelector<HTMLElement>(`[data-message-id="${firstSelected}"] input`)
        ?.focus({ preventScroll: true });
  });
  const wasSelecting = useRef(selecting);
  useEffect(() => {
    if (wasSelecting.current !== selecting) moveFocus();
    wasSelecting.current = selecting;
  }, [selecting]);

  const menuMessage = menu && messages.find(({ id }) => id === menu.id);
  const setMenuRow = (event: { target: EventTarget }) => {
    const id = (event.target as Element).closest<HTMLElement>(".cf-chat__row")?.dataset.messageId;
    setMenu((current) => (!id ? null : id === current?.id ? current : { id, position: null }));
  };
  const openMenu = useCallback((id: string, button: HTMLElement) => {
    const { left, bottom } = button.getBoundingClientRect();
    setMenu({ id, position: { x: left, y: bottom } });
  }, []);
  const actions = useCallback(
    ({ id }: ChatMessage) => (
      <IconButton
        icon={EllipsisVertical}
        label="Message menu"
        size="xs"
        variant="ghost"
        aria-haspopup="menu"
        onClick={(event) => openMenu(id, event.currentTarget)}
      />
    ),
    [openMenu],
  );
  const names = useMemo(() => typingNames(typing), [typing]);
  const labels = getDateLabels();

  if (messages.length === 0) return <EmptyState title="No messages" />;
  return (
    <ContextMenu
      label="Message"
      items={menuMessage ? messageMenu(chat, menuMessage) : []}
      position={menu?.position ?? null}
      onPositionChange={(position) => setMenu((current) => current && { ...current, position })}
      onSelect={({ id }) => menuMessage && onAction(menuMessage, id)}
    >
      <ChatThread
        ref={thread}
        className="thread"
        label={`Messages in ${chat.title}`}
        messages={shown}
        authors={chat.kind === "group" ? "others" : "none"}
        fullHeight
        focusableMessages
        locale={locale}
        timeZone={timeZone}
        dateLabels={labels}
        unreadFrom={unreadFrom}
        typing={names}
        selected={selected ?? undefined}
        onSelectedChange={onSelectedChange}
        actions={selected ? undefined : actions}
        onRetry={({ id }) => retryMessage(chat.id, id)}
        onLoadOlder={
          from > 0
            ? () => {
                const next = Math.max(0, from - PAGE);
                setRange(to - next > MAX ? { from: next, to: next + MAX } : { ...range, from: next });
              }
            : undefined
        }
        onLoadNewer={
          to < messages.length
            ? () => {
                const next = to + PAGE;
                setRange({
                  from: Math.max(from, next - MAX),
                  ...(next < messages.length && { to: next }),
                });
              }
            : undefined
        }
        onJumpToEnd={() => setRange({ from: Math.max(0, messages.length - PAGE) })}
        onContextMenuCapture={setMenuRow}
        onFocusCapture={setMenuRow}
      />
    </ContextMenu>
  );
}
