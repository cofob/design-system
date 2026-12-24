import { EmptyState, Heading, Highlight, Listbox, Stack, type ListboxItem } from "@cofob/design-system-react";
import { useDeferredValue, useMemo } from "react";
import { contacts } from "../data/people";
import { authorName, formatTime, toPlainText } from "../format";
import { openPerson } from "../store/actions";
import { openChat } from "../store/route";
import { getState } from "../store/store";
import { ChatAvatar } from "./ChatAvatar";

const LIMIT = 40;

/** Part of the text around the first result. */
function cut(text: string, query: string): string {
  const start = text.toLowerCase().indexOf(query.toLowerCase()) - 24;
  return start > 0 ? `…${text.slice(text.indexOf(" ", start) + 1)}` : text;
}

function search(query: string) {
  const { chats, messages } = getState();
  const word = query.toLowerCase();
  const matches = (text: string) => text.toLowerCase().includes(word);
  const foundChats = Object.values(chats).filter(({ title }) => matches(title));
  const shown = new Set(foundChats.map(({ id }) => id));
  const foundPeople = contacts.filter(
    ({ id, name, username }) => !shown.has(id) && (matches(name) || matches(`@${username}`)),
  );
  const foundMessages = Object.values(chats)
    .flatMap((chat) => (messages[chat.id] ?? []).map((message) => ({ chat, message })))
    .filter(({ message }) => !message.event && matches(message.text ?? ""))
    .sort((left, right) => right.message.time - left.message.time);
  return { foundChats, foundPeople, foundMessages };
}

export function SearchResults({ query }: { query: string }) {
  const text = useDeferredValue(query);
  const { foundChats, foundPeople, foundMessages } = useMemo(() => search(text), [text]);
  const groups: { title: string; items: ListboxItem[]; open: (id: string) => void }[] = [
    {
      title: "Chats",
      items: foundChats.map((chat) => ({
        id: chat.id,
        label: chat.title,
        leading: <ChatAvatar chat={chat} size="sm" />,
      })),
      open: openChat,
    },
    {
      title: "People",
      items: foundPeople.map(({ id, name, username }) => ({ id, label: name, description: `@${username}` })),
      open: openPerson,
    },
    {
      title: foundMessages.length > LIMIT ? `Messages, ${LIMIT} of ${foundMessages.length}` : "Messages",
      items: foundMessages.slice(0, LIMIT).map(({ chat, message }) => ({
        id: `${chat.id}/${message.id}`,
        label: chat.kind === "group" ? `${authorName(chat, message)} · ${chat.title}` : chat.title,
        description: <Highlight text={cut(toPlainText(message.text ?? ""), text)} query={text} />,
        meta: formatTime(message.time),
      })),
      open: (id: string) => {
        const [chat = "", message] = id.split("/");
        openChat(chat, message);
      },
    },
  ].filter(({ items }) => items.length > 0);
  if (groups.length === 0) return <EmptyState title="No results" />;
  return groups.map(({ title, items, open }) => (
    <Stack key={title} gap="xs">
      <Heading className="search__title" level={2} size="sm">
        {title}
      </Heading>
      <Listbox
        label={title}
        items={items}
        value={[]}
        onClick={(event) => {
          const id = (event.target as Element).closest<HTMLElement>("[data-value]")?.dataset.value;
          if (id) open(id);
        }}
        onOpen={open}
      />
    </Stack>
  ));
}
