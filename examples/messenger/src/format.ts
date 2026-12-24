import { findSticker } from "./data/stickers";
import { firstName, ME, personName } from "./data/people";
import type { Chat, Message } from "./types";

export const locale = "en-GB";
export const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const DAY = 86_400_000;

const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
const shortDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** Time today, the day of this week, or the date. */
export function formatTime(time: number, now = Date.now()): string {
  const days = Math.round((startOfDay(now) - startOfDay(time)) / DAY);
  if (days <= 0) return clock.format(time);
  return days < 7 ? weekday.format(time) : shortDate.format(time);
}

/** The key of a day in `dateLabels` of the thread. */
function dayKey(time: number): string {
  const date = new Date(time);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const getDateLabels = (now = Date.now()) => ({
  [dayKey(now)]: "Today",
  [dayKey(startOfDay(now) - DAY / 2)]: "Yesterday",
});

export const formatDuration = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

const plural = (count: number, one: string, more = `${one}s`) =>
  `${count.toLocaleString(locale)} ${count === 1 ? one : more}`;
export const countMessages = (count: number) => plural(count, "message");
export const countMembers = (chat: Chat) => plural(chat.members.length + 1, "member");
export const countSubscribers = (chat: Chat) => plural(chat.subscribers ?? 1, "subscriber");

const listMark = /^\s*(?:[-*+]|\d+\.)\s+(?:\[[ x]\]\s+)?/u;

/** Text in one line, without the marks of Markdown. A comma separates the items of a list. */
export function toPlainText(text: string): string {
  const lines = text
    .replace(/```\w*\n?/gu, "")
    .replace(/(\*\*|__|~~|`|\*)(\S(?:.*?\S)?)\1/gu, "$2")
    .replace(/\[([^\]]+)\]\([^)]+\)/gu, "$1")
    .split("\n")
    .filter((line) => line.trim());
  return lines
    .map((line, index) => {
      const separator =
        index === 0 ? "" : listMark.test(line) && listMark.test(lines[index - 1]!) ? ", " : " ";
      return separator + line.replace(listMark, "").trim();
    })
    .join("");
}

/** One line for the list of chats and for quotes. */
export function summarize(message: Message): string {
  const text = message.text ? toPlainText(message.text) : "";
  if (message.sticker) return `${findSticker(message.sticker)?.emoji ?? ""} Sticker`.trim();
  if (message.poll) return `Poll: ${message.poll.question}`;
  if (message.voice) return `Voice message, ${formatDuration(message.voice.duration)}`;
  if (message.contact) return text || `Contact: ${personName(message.contact)}`;
  if (text) return text;
  if (message.photos) return message.photos.length > 1 ? `${message.photos.length} photos` : "Photo";
  if (message.video) return "Video";
  if (message.files) return message.files.map(({ name }) => name).join(", ");
  if (message.place) return `Place: ${message.place.name}`;
  return "Message";
}

/** With the name of the author, where it is not clear. */
export function summarizeInChat(chat: Chat, message: Message): string {
  if (message.event || chat.kind === "saved" || chat.kind === "channel") return summarize(message);
  if (message.author === ME || chat.kind === "group")
    return `${firstName(message.author)}: ${summarize(message)}`;
  return summarize(message);
}

export const authorName = (chat: Chat, message: Message) =>
  message.author === "channel" ? chat.title : personName(message.author);
