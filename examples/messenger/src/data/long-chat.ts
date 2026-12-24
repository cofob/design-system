import type { Message } from "../types";
import { ME } from "./people";
import { createRandom } from "./random";

const parts = ["sidebar", "search", "date field", "table", "upload", "settings page", "login form", "menu"];
const states = ["on phones", "in the dark theme", "with a slow network", "after a reload", "in Firefox"];
const lines = [
  (part: string, state: string) => `The ${part} has a wrong height ${state}.`,
  (part: string) => `I will look at the ${part} after lunch.`,
  (part: string, state: string) => `The ${part} works ${state} now.`,
  (part: string) => `Can somebody review the change of the ${part}?`,
  (part: string) => `Merged. The ${part} is in the next release.`,
  (part: string, state: string) => `The test for the ${part} fails ${state}. The log has no error.`,
  (part: string) => `I removed 40 lines from the ${part}, and nothing changed.`,
  () => "Good.",
  () => "Thanks.",
  () => "I see the same here.",
  () => "Done.",
  () => "The build is green again.",
  () => "Let us talk about it tomorrow.",
  (part: string) => `Do we still need the old ${part}?`,
  (part: string, state: string) =>
    `Two people wrote about the ${part}. It is slow ${state}, but only with many rows. I measured it: 180 ms for the first view and 12 ms after that.`,
  () => "The fix is one line:\n\n```css\nmin-inline-size: 0;\n```",
  () => "Run `npm test` before you merge, please.",
  () => "The plan:\n\n1. Fix the tests\n2. Merge\n3. Release on Thursday",
];
const authors = ["mei", "sam", "priya", ME, "sam", "mei"];

export const LONG_CHAT_LENGTH = 4000;

/** Messages of about three months. The last one is some hours old. */
export function createLongChat(now: number): Message[] {
  const random = createRandom(7);
  const pick = <Item>(list: readonly Item[]) => list[Math.floor(random() * list.length)]!;
  const messages: Message[] = [];
  let time = now - 92 * 24 * 60 * 60_000;
  const step = (now - 3 * 60 * 60_000 - time) / LONG_CHAT_LENGTH;
  let author = ME;
  for (let index = 0; index < LONG_CHAT_LENGTH; index += 1) {
    if (random() > 0.35) author = pick(authors);
    time += step * (random() > 0.94 ? 8 : 0.4) * (0.5 + random());
    const message: Message = {
      id: `long-${index}`,
      author,
      time,
      text: pick(lines)(pick(parts), pick(states)),
    };
    if (author === ME) message.status = "read";
    if (index > 10 && random() > 0.92) message.replyTo = `long-${index - 1 - Math.floor(random() * 8)}`;
    if (random() > 0.9)
      message.reactions = { [pick(["👍", "🎉", "👀"])]: [author === "sam" ? "mei" : "sam"] };
    messages.push(message);
  }
  // The random steps end some days too early.
  const rest = now - 3 * 60 * 60_000 - time;
  return messages.map((message) => ({ ...message, time: message.time + rest }));
}
