import { resolve } from "$app/paths";
import { emojiNames } from "./data/emoji";
import type { ChannelId, Person } from "./types";

export type ReferenceType = "person" | "note" | "task" | "file" | "emoji";

export interface Reference {
  type: ReferenceType;
  id: string;
}

/** Paths of the pages. The state is in the query, so that each address is an HTML file on a static server. */
export const paths = {
  channel: (channel: ChannelId) => `/chat/${channel}/`,
  message: (channel: ChannelId, id: string) => `/chat/${channel}/?message=${id}`,
  note: (id: string) => `/notes/?note=${id}`,
  task: (id: string) => `/tasks/?task=${id}`,
  file: (id: string) => `/files/?file=${id}`,
};

/** Adds the base path. */
export const url = (path: string) => resolve(path as "/");

/** Reads the address `#note/parts` of a link in Markdown. */
export function parseReference(href: string): Reference | undefined {
  const [, type, id] = /^#(person|note|task|file|emoji)\/([\w-]+)$/.exec(href) ?? [];
  return type ? { type: type as ReferenceType, id } : undefined;
}

export const firstName = (person: Person) => person.name.split(" ")[0];

export function mentions(text: string, person: Person) {
  return text.toLowerCase().includes(`@${firstName(person).toLowerCase()}`);
}

/** Turns `@Mira` and `:sun:` into Markdown, except in code. */
export function toMarkdown(text: string, people: readonly Person[]) {
  return text
    .split(/(```[\s\S]*?```|`[^`]*`)/)
    .map((part, index) => {
      if (index % 2 === 1) return part;
      return part
        .replace(/@(\p{L}+)/gu, (match, name: string) => {
          const person = people.find((item) => firstName(item).toLowerCase() === name.toLowerCase());
          return person ? `[@${firstName(person)}](#person/${person.id})` : match;
        })
        .replace(/:(\w+):/g, (match, name: string) =>
          emojiNames.includes(name) ? `![${name}](#emoji/${name})` : match,
        );
    })
    .join("");
}

/** The text without Markdown, for search results and notifications. */
export function toPlainText(text: string) {
  return text
    .replace(/```\w*\n?/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*\|?[\s|:-]+\|?\s*$/gm, "")
    .replace(/^#{1,6}\s+|^\s*- \[.\] |[*`|]/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}
