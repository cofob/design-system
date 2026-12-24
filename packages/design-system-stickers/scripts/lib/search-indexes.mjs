// Small indexes for a search in all packs.
import { createRequire } from "node:module";

import { LANGUAGES } from "./descriptions.mjs";

const require = createRequire(import.meta.url);
const GROUPS = [
  ["smileys-emotion", "Smileys"],
  ["people-body", "People"],
  ["animals-nature", "Animals and nature"],
  ["food-drink", "Food and drink"],
  ["travel-places", "Travel and places"],
  ["activities", "Activities"],
  ["objects", "Objects"],
  ["symbols", "Symbols"],
  ["flags", "Flags"],
];

/** Removes the variation selector, which Telegram does not always set. */
export const plainEmoji = (emoji) => emoji.replaceAll("\ufe0f", "");

function emojiNames() {
  const { groups } = require("emojibase-data/meta/groups.json");
  const russian = new Map(
    require("emojibase-data/ru/data.json").map(({ hexcode, label, tags = [] }) => [
      hexcode,
      [label, ...tags],
    ]),
  );
  const names = new Map();
  for (const entry of require("emojibase-data/en/data.json")) {
    const keywords = [...(entry.tags ?? []), ...(russian.get(entry.hexcode) ?? [])];
    for (const { emoji, label, order } of [entry, ...(entry.skins ?? [])]) {
      const group = GROUPS.findIndex(([key]) => key === groups[entry.group]);
      names.set(plainEmoji(emoji), {
        name: label,
        group: group < 0 ? GROUPS.length - 2 : group,
        order: order ?? Number.MAX_SAFE_INTEGER,
        keywords: [...new Set(keywords)].join(" "),
      });
    }
  }
  return names;
}

const position = ({ id }) => id.slice(id.indexOf("/") + 1);
const hash = (file) => file.match(/\.([a-f0-9]{12})\.\w+$/u)[1];

/** All items as short arrays. site/llms.txt describes the fields. */
export function searchIndexes(catalogs) {
  const names = emojiNames();
  const counts = new Map();
  for (const { emoji } of catalogs.flatMap(({ stickers }) => stickers)) {
    counts.set(plainEmoji(emoji), (counts.get(plainEmoji(emoji)) ?? 0) + 1);
  }
  const emoji = [...counts]
    .map(([character, count]) => {
      // A few combinations have no own name. The name of their first character is close.
      const { name, group, order, keywords } = names.get(character) ??
        names.get([...character][0]) ?? { name: character, group: GROUPS.length - 2, order: 0, keywords: "" };
      return { order, entry: { emoji: character, name, group, count, keywords } };
    })
    .toSorted((left, right) => left.entry.group - right.entry.group || left.order - right.order)
    .map(({ entry }) => entry);
  const emojiIndex = new Map(emoji.map((entry, index) => [entry.emoji, index]));
  const items = catalogs.flatMap(({ stickers }, pack) =>
    stickers.map((asset) => {
      const fields = [
        asset.kind === "animated" ? hash(asset.files.webm) : 0,
        asset.needsRepainting ? 1 : 0,
        (asset.nsfw ? 1 : 0) + (asset.meta ? 2 : 0),
      ];
      // Zeros at the end are not in the file.
      while (fields.at(-1) === 0) fields.pop();
      return [
        pack,
        position(asset),
        emojiIndex.get(plainEmoji(asset.emoji)),
        hash(asset.files.webp),
        ...fields,
      ];
    }),
  );
  const texts = LANGUAGES.map((language) => [
    `search/text.${language}.json`,
    {
      version: 1,
      language,
      items: catalogs.flatMap(({ stickers }) => stickers.map(({ alt }) => alt?.short[language] ?? "")),
    },
  ]);
  return new Map([
    ["search/emoji.json", { version: 1, groups: GROUPS.map(([, title]) => title), emoji }],
    ["search/items.json", { version: 1, packs: catalogs.map(({ pack }) => pack.slug), items }],
    ...texts,
  ]);
}
