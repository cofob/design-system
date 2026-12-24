export type PersonId = string;
export type ChannelId = "general" | "hardware" | "firmware" | "website" | "field-tests";
export type Presence = "online" | "away" | "offline";
export type Area = "hardware" | "firmware" | "website" | "field";
export type TaskStatus = "todo" | "doing" | "done";
export type FileKind = "image" | "video" | "audio" | "recording" | "text";

export interface Person {
  id: PersonId;
  name: string;
  role: string;
  presence: Presence;
}

export interface Channel {
  id: ChannelId;
  topic: string;
  /** The person who answers first in this channel. */
  owner: PersonId;
}

export interface Message {
  id: string;
  channel: ChannelId;
  author: PersonId;
  /** Milliseconds, as `Date.now()`. */
  at: number;
  /** Markdown with the additions from `references.ts`. */
  text: string;
  files?: string[];
  sticker?: string;
  voice?: { src: string; seconds: number };
  /** Only own messages have a status. */
  status?: "sending" | "sent" | "failed";
}

export interface NoteVersion {
  id: string;
  at: number;
  author: PersonId;
  title: string;
  body: string;
}

export interface Note {
  id: string;
  title: string;
  /** Markdown */
  body: string;
  tags: string[];
  author: PersonId;
  updatedAt: number;
  /** Older versions, the newest first. */
  versions: NoteVersion[];
}

export interface StoredFile {
  id: string;
  name: string;
  kind: FileKind;
  size: number;
  author: PersonId;
  at: number;
  /** Path in `static/files`, or a data URL of an upload. */
  src?: string;
  /** Content of a text file. */
  text?: string;
  /** The file is too large for localStorage and stays only until the page closes. */
  temporary?: boolean;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  area: Area;
  people: PersonId[];
  /** ISO date, or an empty string. */
  due: string;
  checklist: ChecklistItem[];
  /** ID of the message from which the task was made. */
  message?: string;
}

export interface Notification {
  id: string;
  at: number;
  text: string;
  /** Path without the base. */
  path: string;
  read: boolean;
}
