import { ME, people } from "../data/people";
import type { Chat, Message, State } from "../types";
import { firstName } from "../data/people";
import { countMembers, countSubscribers, formatTime } from "../format";

export interface Unread {
  count: number;
  mention: boolean;
  /** ID of the first new message. */
  first?: string;
}

const mentionsMe = (message: Message) =>
  new RegExp(`(^|\\s)@${people[ME]!.username}\\b`, "u").test(message.text ?? "");

const known = new WeakMap<readonly Message[], { readTime: number; unread: Unread }>();

export function getUnread(chat: Chat, messages: readonly Message[] = []): Unread {
  const cached = known.get(messages);
  if (cached?.readTime === chat.readTime) return cached.unread;
  const unread: Unread = { count: 0, mention: false };
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]!;
    if (message.time <= chat.readTime) break;
    if (message.author === ME || message.event) continue;
    unread.count += 1;
    unread.mention ||= mentionsMe(message);
    unread.first = message.id;
  }
  known.set(messages, { readTime: chat.readTime, unread });
  return unread;
}

export const isUnread = (state: State, chat: Chat) =>
  chat.markedUnread || getUnread(chat, state.messages[chat.id]).count > 0;

/** Pinned chats first, then the chats with the last messages. */
export function sortChats(state: State): Chat[] {
  const time = (chat: Chat) => state.messages[chat.id]?.at(-1)?.time ?? 0;
  return Object.values(state.chats).sort(
    (left, right) => Number(right.pinned) - Number(left.pinned) || time(right) - time(left),
  );
}

export const isEmpty = (state: State, chat: Chat) => !state.messages[chat.id]?.length && !chat.draft;

export const canWrite = (chat: Chat) => chat.kind !== "channel";

/** Second line below the name of a chat. */
export function describeChat(chat: Chat, typing: readonly string[] = [], now = Date.now()): string {
  if (typing.length > 0) return `${chat.kind === "person" ? "" : `${typing.join(", ")} `}typing…`.trimStart();
  if (chat.kind === "group") return countMembers(chat);
  if (chat.kind === "channel") return countSubscribers(chat);
  if (chat.kind === "saved") return "Only you see these messages";
  const person = people[chat.members[0]?.id ?? ""];
  if (!person) return "";
  if (person.online) return "online";
  return `last seen ${formatTime(now - (person.lastSeen ?? 0) * 60_000, now)}`;
}

export const typingNames = (typing: readonly string[] | undefined) => typing?.map(firstName) ?? [];
