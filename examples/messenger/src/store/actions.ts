import { firstName, ME, personName } from "../data/people";
import type { Chat, Content, Folder, Message, PollContent, Settings } from "../types";
import { authorName } from "../format";
import { closeChat, getRoute, openChat } from "./route";
import { respond } from "./simulation";
import { byTime, getState, setState } from "./store";

export const createId = () => crypto.randomUUID().slice(0, 8);

export const getChat = (id: string) => getState().chats[id];
export const getMessages = (chat: string) => getState().messages[chat] ?? [];

export function updateChat(id: string, change: Partial<Chat>): void {
  setState(({ chats }) => (chats[id] ? { chats: { ...chats, [id]: { ...chats[id], ...change } } } : {}));
}

function setMessages(chat: string, change: (list: readonly Message[]) => readonly Message[]): void {
  setState(({ messages }) => ({ messages: { ...messages, [chat]: change(messages[chat] ?? []) } }));
}

export function updateMessage(chat: string, id: string, change: Partial<Message>): void {
  setMessages(chat, (list) =>
    list.map((message) => (message.id === id ? { ...message, ...change } : message)),
  );
}

export function addMessage(chat: string, message: Omit<Message, "id" | "time">): Message {
  // Two messages of the same moment keep their order.
  const time = Math.max(Date.now(), (getMessages(chat).at(-1)?.time ?? 0) + 1);
  const added = { ...message, id: createId(), time };
  setMessages(chat, (list) => [...list, added]);
  return added;
}

function deliver(chat: string, id: string): void {
  setTimeout(() => {
    if (!navigator.onLine) {
      updateMessage(chat, id, { status: "failed" });
      return;
    }
    updateMessage(chat, id, { status: "sent" });
    respond(chat, id);
  }, 600);
}

export function sendMessage(chatId: string, content: Content & Pick<Message, "forwardedFrom">): void {
  const chat = getChat(chatId);
  if (!chat) return;
  const { id, time } = addMessage(chatId, {
    ...content,
    author: ME,
    status: "sending",
    ...(chat.replyTo !== undefined && { replyTo: chat.replyTo }),
  });
  updateChat(chatId, { draft: "", replyTo: undefined, readTime: time, archived: false });
  deliver(chatId, id);
}

export function retryMessage(chat: string, id: string): void {
  updateMessage(chat, id, { status: "sending" });
  deliver(chat, id);
}

export function editMessage(chat: string, id: string, text: string): void {
  if (getMessages(chat).find((message) => message.id === id)?.text !== text)
    updateMessage(chat, id, { text, edited: true });
}

/** Returns a function that puts the messages back. */
export function deleteMessages(chat: string, ids: readonly string[]): () => void {
  const deleted = getMessages(chat).filter(({ id }) => ids.includes(id));
  setMessages(chat, (list) => list.filter(({ id }) => !ids.includes(id)));
  return () => setMessages(chat, (list) => [...list, ...deleted].sort(byTime));
}

export function forwardMessages(from: string, ids: readonly string[], to: string): void {
  const chat = getChat(from);
  if (!chat) return;
  for (const message of getMessages(from).filter(({ id }) => ids.includes(id))) {
    const { text, photos, video, files, voice, sticker, poll, link, contact, place, forwardedFrom } = message;
    const content = { text, photos, video, files, voice, sticker, link, contact, place };
    sendMessage(to, {
      ...content,
      ...(poll && { poll: { ...poll, vote: [] } }),
      forwardedFrom: forwardedFrom ?? authorName(chat, message),
    });
  }
}

export function toggleReaction(chat: string, id: string, emoji: string, person = ME): void {
  const reactions = getMessages(chat).find((message) => message.id === id)?.reactions ?? {};
  const names = reactions[emoji] ?? [];
  const next = names.includes(person) ? names.filter((name) => name !== person) : [...names, person];
  const others = Object.fromEntries(Object.entries(reactions).filter(([key]) => key !== emoji));
  // A known emoji keeps its place in the row.
  updateMessage(chat, id, { reactions: next.length > 0 ? { ...reactions, [emoji]: next } : others });
}

export function togglePin(chatId: string, id: string): void {
  const chat = getChat(chatId);
  if (!chat) return;
  const { pinnedMessages } = chat;
  updateChat(chatId, {
    pinnedMessages: pinnedMessages.includes(id)
      ? pinnedMessages.filter((pinned) => pinned !== id)
      : [...pinnedMessages, id],
  });
}

export const vote = (chat: string, id: string, poll: PollContent, ids: readonly string[]) =>
  updateMessage(chat, id, { poll: { ...poll, vote: ids } });

export function markRead(id: string): void {
  const chat = getChat(id);
  const last = getMessages(id).at(-1)?.time ?? 0;
  if (chat && (chat.readTime < last || chat.markedUnread))
    updateChat(id, { readTime: Math.max(last, chat.readTime), markedUnread: false });
}

/** The chat of a person. It is new if the user deleted it. */
export function openPerson(id: string): void {
  if (id === ME) {
    openChat("saved");
    return;
  }
  if (!getChat(id)) addChat({ id, kind: "person", title: personName(id), members: [{ id, role: "member" }] });
  openChat(id);
}

function addChat(options: Pick<Chat, "id" | "kind" | "title" | "members">): void {
  const chat: Chat = {
    pinned: false,
    muted: false,
    archived: false,
    readTime: Date.now(),
    markedUnread: false,
    draft: "",
    pinnedMessages: [],
    ...options,
  };
  setState(({ chats }) => ({ chats: { ...chats, [chat.id]: chat } }));
}

export function createGroup(title: string, members: readonly string[]): void {
  const id = `group-${createId()}`;
  addChat({ id, kind: "group", title, members: members.map((member) => ({ id: member, role: "member" })) });
  addMessage(id, { author: ME, event: true, text: "You created the group" });
  openChat(id);
}

export function removeMember(chatId: string, id: string): void {
  const chat = getChat(chatId);
  if (!chat) return;
  updateChat(chatId, { members: chat.members.filter((member) => member.id !== id) });
  addMessage(chatId, { author: ME, event: true, text: `You removed ${firstName(id)}` });
}

export function addMembers(chatId: string, ids: readonly string[]): void {
  const chat = getChat(chatId);
  if (!chat || ids.length === 0) return;
  updateChat(chatId, { members: [...chat.members, ...ids.map((id) => ({ id, role: "member" as const }))] });
  addMessage(chatId, { author: ME, event: true, text: `You added ${ids.map(firstName).join(", ")}` });
}

/** Returns a function that puts the chat back. */
export function deleteChat(id: string): () => void {
  const { chats, messages, folders } = getState();
  const chat = chats[id];
  const list = messages[id] ?? [];
  if (getRoute().chat === id) closeChat();
  setState({
    chats: Object.fromEntries(Object.entries(chats).filter(([key]) => key !== id)),
    messages: { ...messages, [id]: [] },
  });
  return () => {
    if (!chat) return;
    setState((current) => ({
      chats: { ...current.chats, [id]: chat },
      messages: { ...current.messages, [id]: list },
      folders,
    }));
  };
}

export function toggleFolder(folder: string, chat: string): void {
  setState(({ folders }) => ({
    folders: folders.map((item) =>
      item.id !== folder
        ? item
        : {
            ...item,
            chats: item.chats.includes(chat) ? item.chats.filter((id) => id !== chat) : [...item.chats, chat],
          },
    ),
  }));
}

export const addFolder = (name: string, chats: Folder["chats"] = []) =>
  setState(({ folders }) => ({ folders: [...folders, { id: `folder-${createId()}`, name, chats }] }));
export const removeFolder = (id: string) =>
  setState(({ folders }) => ({ folders: folders.filter((folder) => folder.id !== id) }));

export const updateSettings = (change: Partial<Settings>) =>
  setState(({ settings }) => ({ settings: { ...settings, ...change } }));
