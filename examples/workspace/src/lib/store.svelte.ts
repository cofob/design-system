import { sampleFiles } from "./data/files";
import { sampleMessages } from "./data/messages";
import { sampleNotes } from "./data/notes";
import { channels, samplePeople, YOU } from "./data/people";
import { sampleTasks } from "./data/tasks";
import { daysAgo, minutesAgo } from "./time";
import type { ChannelId, Message, Note, Notification, Person, StoredFile, Task, TaskStatus } from "./types";

const STORAGE_KEY = "example-workspace";
const SAVE_DELAY = 300;
/** Time without changes after which the next change of a note makes a new version. */
const VERSION_GAP = 5 * 60_000;

interface Data {
  people: Person[];
  messages: Message[];
  notes: Note[];
  files: StoredFile[];
  tasks: Task[];
  notifications: Notification[];
  /** Time of the last visit of each channel. */
  readAt: Record<ChannelId, number>;
  /** False until the first dialog closes. */
  welcomed: boolean;
}

function sampleData(): Data {
  return {
    people: structuredClone(samplePeople),
    messages: sampleMessages(),
    notes: sampleNotes(),
    files: sampleFiles(),
    tasks: sampleTasks(),
    notifications: [
      {
        id: "interval",
        at: minutesAgo(20),
        text: "Jonas mentioned you in firmware",
        path: "/chat/firmware/?message=firmware-15",
        read: false,
      },
      {
        id: "bearings",
        at: minutesAgo(48),
        text: "Mira mentioned you in general",
        path: "/chat/general/?message=general-16",
        read: false,
      },
      {
        id: "case",
        at: daysAgo(1, "16:12"),
        text: "Lena added you to the task Choose the final case",
        path: "/tasks/?task=final-case",
        read: true,
      },
    ],
    readAt: {
      general: minutesAgo(60),
      hardware: minutesAgo(60),
      firmware: minutesAgo(100),
      website: minutesAgo(60),
      "field-tests": minutesAgo(60),
    },
    welcomed: false,
  };
}

function load(): Data {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const data = { ...sampleData(), ...(JSON.parse(saved) as Partial<Data>) };
      // The page closed before the message was sent.
      for (const message of data.messages) if (message.status === "sending") message.status = "failed";
      return data;
    }
  } catch {
    // Without storage, or with broken data, the application starts with the sample.
  }
  return sampleData();
}

/** All data of the application. The pages read it and call its methods. */
class Workspace {
  #data = $state(load());
  /** Set by the switch in the menu of the user. Messages then fail. */
  connected = $state(true);
  /** False if the browser does not accept the data. */
  saved = $state(true);

  constructor() {
    $effect.root(() => {
      $effect(() => {
        const files = this.#data.files.filter((file) => !file.temporary);
        const json = JSON.stringify({ ...this.#data, files });
        const timer = setTimeout(() => {
          try {
            localStorage.setItem(STORAGE_KEY, json);
            this.saved = true;
          } catch {
            this.saved = false;
          }
        }, SAVE_DELAY);
        return () => clearTimeout(timer);
      });
    });
  }

  get people() {
    return this.#data.people;
  }
  get messages() {
    return this.#data.messages;
  }
  get notes() {
    return this.#data.notes;
  }
  get files() {
    return this.#data.files;
  }
  get tasks() {
    return this.#data.tasks;
  }
  get notifications() {
    return this.#data.notifications;
  }
  get welcomed() {
    return this.#data.welcomed;
  }
  set welcomed(value) {
    this.#data.welcomed = value;
  }

  get you() {
    return this.person(YOU);
  }

  reset() {
    this.#data = sampleData();
    this.connected = true;
  }

  person(id: string) {
    return this.people.find((person) => person.id === id) ?? this.people[0];
  }

  /** Changes the name of the user, also in the messages that mention it. */
  rename(name: string) {
    const [before, after] = [this.you.name, name].map((value) => `@${value.split(" ")[0]}`);
    this.you.name = name;
    for (const message of this.messages) message.text = message.text.replaceAll(before, after);
  }

  // Messages

  message(id: string) {
    return this.messages.find((message) => message.id === id);
  }

  inChannel(channel: ChannelId) {
    return this.messages.filter((message) => message.channel === channel);
  }

  unread(channel: ChannelId) {
    const since = this.#data.readAt[channel];
    return this.messages.filter(
      (message) => message.channel === channel && message.author !== YOU && message.at > since,
    ).length;
  }

  markRead(channel: ChannelId) {
    this.#data.readAt[channel] = Date.now();
  }

  addMessage(message: Omit<Message, "id" | "at">) {
    const added: Message = { ...message, id: crypto.randomUUID(), at: Date.now() };
    this.messages.push(added);
    return added.id;
  }

  setStatus(id: string, status: Message["status"]) {
    const message = this.message(id);
    if (message) message.status = status;
  }

  // Notes

  note(id: string | null) {
    return this.notes.find((note) => note.id === id);
  }

  addNote(title = "", body = "") {
    const id = crypto.randomUUID();
    this.notes.unshift({ id, title, body, tags: [], author: YOU, updatedAt: Date.now(), versions: [] });
    return id;
  }

  updateNote(id: string, changes: Partial<Pick<Note, "title" | "body" | "tags">>) {
    const note = this.note(id);
    if (!note) return;
    const hasText = note.title !== "" || note.body !== "";
    if (hasText && Date.now() - note.updatedAt > VERSION_GAP) this.#keepVersion(note);
    Object.assign(note, changes, { author: YOU, updatedAt: Date.now() });
  }

  restoreVersion(id: string, versionId: string) {
    const note = this.note(id);
    const version = note?.versions.find((item) => item.id === versionId);
    if (!note || !version) return;
    this.#keepVersion(note);
    Object.assign(note, { title: version.title, body: version.body, author: YOU, updatedAt: Date.now() });
  }

  #keepVersion({ title, body, author, updatedAt, versions }: Note) {
    versions.unshift({ id: crypto.randomUUID(), at: updatedAt, author, title, body });
  }

  /** Returns a function that brings the note back. */
  deleteNote(id: string) {
    return this.#remove(this.notes, id);
  }

  // Files

  file(id: string | null) {
    return this.files.find((file) => file.id === id);
  }

  addFile(file: Omit<StoredFile, "id" | "at" | "author">) {
    const id = crypto.randomUUID();
    this.files.unshift({ ...file, id, at: Date.now(), author: YOU });
    return id;
  }

  /** Returns a function that brings the file back. */
  deleteFile(id: string) {
    return this.#remove(this.files, id);
  }

  // Tasks

  task(id: string | null) {
    return this.tasks.find((task) => task.id === id);
  }

  addTask(task: Omit<Task, "id">) {
    const id = crypto.randomUUID();
    this.tasks.unshift({ ...task, id });
    return id;
  }

  /** Moves the task before another task, or to the end of the column. */
  moveTask(id: string, status: TaskStatus, beforeId?: string) {
    if (id === beforeId) return;
    const index = this.tasks.findIndex((task) => task.id === id);
    if (index < 0) return;
    const [task] = this.tasks.splice(index, 1);
    task.status = status;
    const before = this.tasks.findIndex((item) => item.id === beforeId);
    this.tasks.splice(before < 0 ? this.tasks.length : before, 0, task);
  }

  /** Returns a function that brings the task back. */
  deleteTask(id: string) {
    return this.#remove(this.tasks, id);
  }

  // Notifications

  notify(text: string, path: string) {
    this.notifications.unshift({ id: crypto.randomUUID(), at: Date.now(), text, path, read: false });
  }

  markNotificationsRead() {
    for (const notification of this.notifications) notification.read = true;
  }

  #remove<Item extends { id: string }>(items: Item[], id: string) {
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return () => {};
    const [item] = items.splice(index, 1);
    return () => void items.splice(index, 0, item);
  }
}

export const workspace = new Workspace();
export { channels, YOU };
