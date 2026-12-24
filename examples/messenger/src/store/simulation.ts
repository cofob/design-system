/** The other people. They read, type, answer, and react. The same steps always have the same result. */
import { ME, people } from "../data/people";
import { photos } from "../data/photos";
import { authorName, summarize } from "../format";
import type { Content, Message } from "../types";
import { addMessage, getChat, getMessages, toggleReaction, updateMessage } from "./actions";
import { openChat } from "./route";
import { getState, setState } from "./store";

const answers = {
  question: [
    "Yes, that works for me.",
    "I am not sure. I will look and write to you.",
    "Tomorrow after ten is better.",
  ],
  text: ["Good.", "Thanks, I have it.", "Fine for me.", "I will do that today.", "Let us do it like that."],
  photos: ["Nice light. Where is that?", "I like the first one."],
  files: ["Thanks. I will read it this evening."],
  voice: ["I am in a meeting. I will listen to it later."],
  place: ["I know this place. See you there."],
  poll: ["I voted."],
  sticker: ["😄"],
};

function findAnswer(message: Message, count: number): string {
  const list =
    (message.photos && answers.photos) ??
    (message.files && answers.files) ??
    (message.voice && answers.voice) ??
    (message.place && answers.place) ??
    (message.poll && answers.poll) ??
    (message.sticker && answers.sticker) ??
    (message.text?.includes("?") ? answers.question : answers.text);
  return list[count % list.length]!;
}

const timers = new Map<string, ReturnType<typeof setTimeout>>();

/** One task for each key. A new one replaces it. */
function schedule(key: string, delay: number, task: () => void): void {
  clearTimeout(timers.get(key));
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      if (getState().settings.activity) task();
    }, delay),
  );
}

function setTyping(chat: string, person: string, active: boolean): void {
  setState(({ typing }) => {
    const others = (typing[chat] ?? []).filter((id) => id !== person);
    return { typing: { ...typing, [chat]: active ? [...others, person] : others } };
  });
}

function notify(chatId: string, message: Message): void {
  const chat = getChat(chatId);
  if (!chat || chat.muted || !getState().settings.notify || !document.hidden) return;
  try {
    const notification = new Notification(chat.title, {
      body: `${chat.kind === "group" ? `${authorName(chat, message)}: ` : ""}${summarize(message)}`,
      tag: chatId,
    });
    notification.onclick = () => {
      focus();
      openChat(chatId, message.id);
    };
  } catch {
    // Some phones show notifications only from a service worker.
  }
}

function receive(chat: string, author: string, content: Content & Pick<Message, "replyTo">): void {
  if (getChat(chat)) notify(chat, addMessage(chat, { ...content, author }));
}

function type(chat: string, author: string, content: Content & Pick<Message, "replyTo">): void {
  setTyping(chat, author, true);
  setTimeout(
    () => {
      setTyping(chat, author, false);
      receive(chat, author, content);
    },
    1200 + (content.text?.length ?? 0) * 25,
  );
}

/** Runs after a message of the user was sent. */
export function respond(chatId: string, id: string): void {
  const chat = getChat(chatId);
  const active = chat?.members.filter((member) => people[member.id]?.online) ?? [];
  const message = getMessages(chatId).find((candidate) => candidate.id === id);
  if (!message || active.length === 0) return;
  const count = getMessages(chatId).filter(({ author }) => author === ME).length;
  const named = active.find((member) => message.text?.includes(`@${people[member.id]!.username}`));
  const person = (named ?? active[count % active.length]!).id;
  schedule(`read ${chatId}`, 900, () => {
    for (const { author, status, id: sent } of getMessages(chatId).slice(-20))
      if (author === ME && status === "sent") updateMessage(chatId, sent, { status: "read" });
  });
  if (message.poll)
    schedule(`vote ${id}`, 1600, () => {
      const poll = getMessages(chatId).find((candidate) => candidate.id === id)?.poll;
      if (!poll) return;
      const options = poll.options.map((option, index) =>
        index === count % poll.options.length ? { ...option, votes: option.votes + 1 } : option,
      );
      updateMessage(chatId, id, { poll: { ...poll, options } });
    });
  if (count % 3 === 0) schedule(`react ${id}`, 1800, () => toggleReaction(chatId, id, "👍", person));
  schedule(`answer ${chatId}`, 2200, () =>
    type(chatId, person, {
      text: findAnswer(message, count),
      ...(chat?.kind === "group" && { replyTo: id }),
    }),
  );
}

/** Messages that come without a message of the user. The list ends, so the page becomes quiet. */
const events: readonly (readonly [seconds: number, run: () => void])[] = [
  [8, () => type("mei", "mei", { text: "And the adapter, if you have it." })],
  [14, () => type("ridge", "tomas", { text: "I bring coffee for all." })],
  [16, () => toggleReaction("ridge", "r19", "👍", "ada")],
  [22, () => type("frontend", "sam", { text: "The release is out. The notes are in the channel." })],
  [12, () => receive("releases", "channel", { text: "**5.3**\n\n- The date field accepts a range" })],
  [25, () => type("ada", "ada", { photos: [photos.coast], text: "And now it is sunny." })],
  [30, () => type("ridge", "mei", { text: "Then I am at the station at 7:30." })],
  [20, () => receive("trails", "channel", { text: "**High pass:** open again. Ice in the morning." })],
];

let eventTimer: ReturnType<typeof setTimeout> | undefined;

export function startEvents(): void {
  clearTimeout(eventTimer);
  const next = getState().events;
  const event = events[next];
  if (!event) return;
  eventTimer = setTimeout(() => {
    if (getState().settings.activity) {
      event[1]();
      setState({ events: next + 1 });
    }
    startEvents();
  }, event[0] * 1000);
}
