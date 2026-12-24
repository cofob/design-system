export interface Person {
  id: string;
  name: string;
  /** Written after @ in a message. */
  username: string;
  phone: string;
  about: string;
  online: boolean;
  /** Minutes before the start of the data. */
  lastSeen?: number;
}

export type ChatKind = "person" | "group" | "channel" | "saved";
export type Role = "owner" | "admin" | "member";

export interface Chat {
  id: string;
  kind: ChatKind;
  title: string;
  about?: string;
  /** Path of a picture. Without it, the avatar shows the first letters. */
  image?: string;
  /** People of a group, without the user. A person chat has one. */
  members: readonly { id: string; role: Role }[];
  subscribers?: number;
  pinned: boolean;
  muted: boolean;
  archived: boolean;
  /** Messages after this time are new. */
  readTime: number;
  markedUnread: boolean;
  draft: string;
  /** Message that the next message answers. It stays with the draft. */
  replyTo?: string;
  pinnedMessages: readonly string[];
}

export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface FileItem {
  id: string;
  name: string;
  size: number;
  src?: string;
}

export interface Voice {
  src: string;
  duration: number;
  waveform: readonly number[];
}

export interface PollContent {
  question: string;
  options: readonly { id: string; label: string; votes: number }[];
  multiple: boolean;
  closed: boolean;
  vote: readonly string[];
}

export interface LinkContent {
  href: string;
  title: string;
  description: string;
  site: string;
  image?: string;
}

export interface Content {
  /** Markdown. */
  text?: string;
  photos?: readonly Photo[];
  video?: { src: string; label: string; duration: number };
  files?: readonly FileItem[];
  voice?: Voice;
  /** ID of a sticker in data/stickers.ts. */
  sticker?: string;
  poll?: PollContent;
  link?: LinkContent;
  /** ID of a person. */
  contact?: string;
  place?: { name: string; address: string };
}

export interface Message extends Content {
  id: string;
  author: string;
  time: number;
  /** ID of a message of the same chat. */
  replyTo?: string;
  /** Name of the first author. */
  forwardedFrom?: string;
  /** The text is a note in the center, such as "Ada created the group". */
  event?: boolean;
  edited?: boolean;
  status?: "sending" | "sent" | "read" | "failed";
  /** People for each emoji. */
  reactions?: Readonly<Record<string, readonly string[]>>;
}

export interface Folder {
  id: string;
  name: string;
  chats: readonly string[];
}

export interface Settings {
  /** Browser notifications. */
  notify: boolean;
  /** People answer, write, and read. */
  activity: boolean;
}

export type Messages = Readonly<Record<string, readonly Message[]>>;

export interface State {
  seededAt: number;
  chats: Readonly<Record<string, Chat>>;
  messages: Messages;
  folders: readonly Folder[];
  settings: Settings;
  /** Names of the people who write now, for each chat. */
  typing: Readonly<Record<string, readonly string[]>>;
  /** Number of background events that ran. */
  events: number;
  /** The last chat of a wide window. */
  lastChat: string;
  /** False if the browser does not save. */
  saved: boolean;
}
