import {
  ActionBar,
  Button,
  DropdownMenu,
  IconButton,
  MessageQuote,
  Panel,
  SearchField,
} from "@cofob/design-system-react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  EllipsisVertical,
  Forward,
  PanelRight,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChatAvatar } from "../chats/ChatAvatar";
import { chatMenu, useChatMenuAction } from "../chats/chat-menu";
import { countMessages, summarize } from "../format";
import { markRead, updateChat } from "../store/actions";
import { closeChat, openChat, useRoute } from "../store/route";
import { canWrite, describeChat, getUnread, typingNames } from "../store/selectors";
import { useApp } from "../store/store";
import { openDialog } from "../store/ui";
import type { Chat, Message } from "../types";
import { Composer } from "./Composer";
import { useMessageActions } from "./message-menu";
import { Thread } from "./Thread";

const none: readonly Message[] = [];

function findInChat(messages: readonly Message[], query: string): string[] {
  const word = query.trim().toLowerCase();
  if (!word) return [];
  return messages.filter(({ text }) => text?.toLowerCase().includes(word)).map(({ id }) => id);
}

/** Mount it with the chat as the key. */
export function Conversation({
  chat,
  back,
  infoOpen,
  onInfo,
}: {
  chat: Chat;
  /** Shows a button that goes to the list of chats. */
  back: boolean;
  infoOpen: boolean;
  onInfo: () => void;
}) {
  const state = useApp((value) => value);
  const messages = state.messages[chat.id] ?? none;
  const typing = state.typing[chat.id];
  const route = useRoute();
  const [unreadFrom] = useState(() => getUnread(chat, messages).first);
  const [selected, setSelected] = useState<readonly string[] | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState<string | null>(null);
  /** Index of the shown result from the newest one, or -1. */
  const [current, setCurrent] = useState(-1);
  const runChatAction = useChatMenuAction();
  const actions = useMessageActions(chat, { onEdit: setEditingId, onSelect: (id) => setSelected([id]) });

  // The route is a new object after each click on a quote, so the same message shows again.
  const target = useMemo(
    () => (route.chat === chat.id && route.message ? { id: route.message } : null),
    [route, chat.id],
  );

  useEffect(() => {
    const read = () => document.hidden || markRead(chat.id);
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, [chat.id, messages]);

  const found = useMemo(() => findInChat(messages, query ?? ""), [messages, query]);
  const searchField = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const showResult = (index: number) => {
    if (found.length === 0) return;
    const next = (index + found.length) % found.length;
    setCurrent(next);
    openChat(chat.id, found[found.length - 1 - next]);
  };
  const searching = query !== null;
  useEffect(() => {
    if (searching) searchField.current?.focus();
  }, [searching]);

  const selectedMessages = selected ? messages.filter(({ id }) => selected.includes(id)) : none;
  const selectedIds = selectedMessages.map(({ id }) => id);
  const pinned = messages.findLast(({ id }) => chat.pinnedMessages.includes(id));

  return (
    <Panel
      className="conversation"
      title={chat.title}
      description={describeChat(chat, typingNames(typing))}
      padding="none"
      scrollable={false}
      leading={
        <>
          {back && (
            <IconButton
              icon={ArrowLeft}
              label="Back to chats"
              size="sm"
              variant="ghost"
              onClick={closeChat}
            />
          )}
          <ChatAvatar chat={chat} size="sm" />
        </>
      }
      actions={
        <>
          <IconButton
            ref={searchButton as never}
            icon={Search}
            label="Search in this chat"
            size="sm"
            variant="ghost"
            aria-pressed={searching}
            onClick={() => setQuery(searching ? null : "")}
          />
          <IconButton
            icon={PanelRight}
            label="Information"
            size="sm"
            variant="ghost"
            aria-pressed={infoOpen}
            onClick={onInfo}
          />
          <DropdownMenu
            trigger={<IconButton icon={EllipsisVertical} label="Chat menu" size="sm" variant="ghost" />}
            items={chatMenu(state, chat)}
            onSelect={({ id }) => runChatAction(chat, id)}
          />
        </>
      }
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        if (selected) setSelected(null);
        else if (searching) {
          setQuery(null);
          searchButton.current?.focus();
        }
      }}
      footer={
        selected ? (
          <ActionBar
            actions={
              <>
                <IconButton
                  icon={Copy}
                  label="Copy"
                  size="sm"
                  variant="ghost"
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    void actions.copy(selectedMessages);
                    setSelected(null);
                  }}
                />
                <IconButton
                  icon={Forward}
                  label="Forward"
                  size="sm"
                  variant="ghost"
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    openDialog({ name: "forward", chat: chat.id, ids: selectedIds });
                    setSelected(null);
                  }}
                />
                <IconButton
                  icon={Trash2}
                  label="Delete"
                  size="sm"
                  variant="ghost"
                  disabled={selectedIds.length === 0}
                  onClick={() => {
                    actions.remove(selectedIds);
                    setSelected(null);
                  }}
                />
                <IconButton
                  icon={X}
                  label="Cancel"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelected(null)}
                />
              </>
            }
          >
            {countMessages(selectedIds.length)}
          </ActionBar>
        ) : canWrite(chat) ? (
          <Composer
            chat={chat}
            messages={messages}
            editing={messages.find(({ id }) => id === editingId)}
            onEdit={setEditingId}
          />
        ) : (
          <Button fullWidth variant="ghost" onClick={() => updateChat(chat.id, { muted: !chat.muted })}>
            {chat.muted ? "Unmute" : "Mute"}
          </Button>
        )
      }
    >
      <div className="conversation__body">
        {searching && (
          <Panel
            className="conversation__bar"
            aria-label="Search in this chat"
            toolbar={
              <SearchField
                ref={searchField}
                aria-label="Search in this chat"
                placeholder="Search"
                size="sm"
                value={query}
                onValueChange={(value) => {
                  setQuery(value);
                  setCurrent(-1);
                }}
                onSearch={() => showResult(current + 1)}
              />
            }
            actions={
              <>
                <span role="status">
                  {query.trim() &&
                    (found.length === 0
                      ? "No results"
                      : current < 0
                        ? `${found.length} found`
                        : `${current + 1} of ${found.length}`)}
                </span>
                <IconButton
                  icon={ChevronUp}
                  label="Older result"
                  size="sm"
                  variant="ghost"
                  disabled={found.length === 0}
                  onClick={() => showResult(current + 1)}
                />
                <IconButton
                  icon={ChevronDown}
                  label="Newer result"
                  size="sm"
                  variant="ghost"
                  disabled={found.length === 0}
                  onClick={() => showResult(current - 1)}
                />
                <IconButton
                  icon={X}
                  label="Close search"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setQuery(null);
                    searchButton.current?.focus();
                  }}
                />
              </>
            }
          />
        )}
        {pinned && !searching && (
          <Panel
            className="conversation__bar"
            aria-label="Pinned message"
            toolbar={
              <MessageQuote
                author="Pinned message"
                onSelect={() => openChat(chat.id, pinned.id)}
                onRemove={
                  canWrite(chat)
                    ? () =>
                        updateChat(chat.id, {
                          pinnedMessages: chat.pinnedMessages.filter((id) => id !== pinned.id),
                        })
                    : undefined
                }
                removeLabel="Unpin"
              >
                {summarize(pinned)}
              </MessageQuote>
            }
          />
        )}
        <Thread
          chat={chat}
          messages={messages}
          typing={typing}
          unreadFrom={unreadFrom}
          target={target}
          keepFocus={searching}
          selected={selected}
          onSelectedChange={setSelected}
          onAction={(message, action) => actions.run(message, action)}
        />
      </div>
    </Panel>
  );
}
