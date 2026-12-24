import { toast } from "@cofob/design-system-svelte";
import { goto } from "$app/navigation";
import { firstName, mentions, paths, toPlainText, url } from "./references";
import { channels, workspace, YOU } from "./store.svelte";
import type { ChannelId, Message, Person } from "./types";

// This file replaces a server. It confirms the messages of the user, and a colleague answers.

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** Names of the people who type now, by channel. */
export const typing = $state<Partial<Record<ChannelId, string[]>>>({});

/** The channel on the screen. Its new messages make no notification. */
export const view = $state<{ channel: ChannelId | null }>({ channel: null });

const answers: Record<string, { question: string; other: string[] }> = {
  mira: {
    question: "I will measure it today and write the result here.",
    other: ["Good. I will change the wiring if we need it.", "OK for me."],
  },
  jonas: {
    question: "Yes, I can do that. I will test it on station 3 first.",
    other: ["I will add it to the next version.", "Clear, thanks."],
  },
  priya: {
    question: "Yes. It is on the test page in one hour.",
    other: ["I will look at it after lunch.", "Thanks, I changed the page."],
  },
  tomas: {
    question: "I can check that on Saturday at the river.",
    other: ["Good to know before the next visit.", "OK, I take it with me."],
  },
  lena: {
    question: "I think so. I will print a small part and try it.",
    other: ["The case has enough space for that.", "Fine. I will change the drawing."],
  },
};

let count = 0;

function answerOf(person: Person, message: Message) {
  const file = workspace.file(message.files?.[0] ?? null);
  if (file) return `I opened ${file.name}. Looks good.`;
  if (message.voice) return "I will listen to it in a minute.";
  if (message.sticker) return ":sun:";
  const { question, other } = answers[person.id];
  return message.text.includes("?") ? question : other[count++ % other.length];
}

/** The mentioned person answers. Without a mention, it is the owner of the channel. */
function whoAnswers(message: Message) {
  const mentioned = workspace.people.find((person) => person.id !== YOU && mentions(message.text, person));
  return mentioned ?? workspace.person(channels.find(({ id }) => id === message.channel)?.owner ?? "mira");
}

async function answer(message: Message) {
  const person = whoAnswers(message);
  await wait(900);
  typing[message.channel] = [firstName(person)];
  await wait(1800);
  typing[message.channel] = [];
  const text = answerOf(person, message);
  const id = workspace.addMessage({ channel: message.channel, author: person.id, text });
  if (view.channel === message.channel) return;

  const path = paths.message(message.channel, id);
  workspace.notify(`${firstName(person)} answered in ${message.channel}`, path);
  toast({
    title: `${firstName(person)} in ${message.channel}`,
    description: toPlainText(text),
    action: { label: "Open", onClick: () => void goto(url(path)) },
  });
}

/** Sends a new or failed message. Without a connection, it fails. */
export async function deliver(id: string) {
  workspace.setStatus(id, "sending");
  await wait(600);
  workspace.setStatus(id, workspace.connected ? "sent" : "failed");
  const message = workspace.message(id);
  if (message?.status === "sent") await answer(message);
}

export function send(message: Pick<Message, "channel" | "text" | "files" | "sticker" | "voice">) {
  void deliver(workspace.addMessage({ ...message, author: YOU, status: "sending" }));
}

/** Reports the progress of an upload from 0 to 100. Without a connection, it fails in the middle. */
export async function upload(onProgress: (progress: number) => void) {
  for (let progress = 0; progress <= 100; progress += 20) {
    onProgress(progress);
    await wait(150);
    if (progress >= 40 && !workspace.connected) throw new Error("No connection");
  }
}
