import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { componentIndexes } from "../scripts/lib/component-indexes.mjs";
import { renderLlms } from "../scripts/build-site.mjs";
import { searchIndexes } from "../scripts/lib/search-indexes.mjs";
import { packs } from "../src/index.js";

type Item = [number, string, number, string, (string | 0)?, (0 | 1)?, number?];
interface Asset {
  emoji: string;
  kind: string;
  files: { webp: string; webm?: string };
  needsRepainting?: boolean;
}

const generated = path.resolve(import.meta.dirname, "../src/generated");
const catalogs = await Promise.all(
  packs.map(
    async ({ catalogPath }) =>
      JSON.parse(await readFile(path.join(generated, "catalogs", catalogPath), "utf8")) as {
        stickers: Asset[];
      },
  ),
);
const indexes = searchIndexes(catalogs);
const { emoji, groups } = indexes.get("search/emoji.json") as {
  emoji: { emoji: string; name: string; count: number; group: number; keywords: string }[];
  groups: string[];
};
const list = indexes.get("search/items.json") as { packs: string[]; items: Item[] };

it("leads from a short item to its files, as llms.txt describes", () => {
  const assets = catalogs.flatMap(({ stickers }) => stickers);
  expect(list.items).toHaveLength(assets.length);
  const wrong = assets.filter((asset, index) => {
    const [pack, position, character, still, animation, repaint] = list.items[index]!;
    const id = `${list.packs[pack]}/${position}`;
    const webp = animation ? `${id}.first-frame.${still}.webp` : `${id}.${still}.webp`;
    return (
      webp !== asset.files.webp ||
      (animation ? `${id}.${animation}.webm` : undefined) !== asset.files.webm ||
      emoji[character]?.emoji !== asset.emoji.replaceAll("\ufe0f", "") ||
      Boolean(repaint) !== Boolean(asset.needsRepainting)
    );
  });
  expect(wrong).toEqual([]);
});

it("names and counts each emoji", () => {
  expect(emoji.reduce((sum, { count }) => sum + count, 0)).toBe(list.items.length);
  expect(emoji.every(({ name, group }) => name && groups[group])).toBe(true);
  const fox = emoji.find((entry) => entry.emoji === "🦊");
  expect(fox).toMatchObject({ name: "fox", group: groups.indexOf("Animals and nature") });
  expect(fox?.keywords).toContain("лиса");
});

it("has the tags and the texts of each item", () => {
  const files = { original: "a/001.original.0123456789ab.webp", webp: "a/001.0123456789ab.webp" };
  const short = { en: "Fox", ru: "Лиса", pl: "Lis" };
  const asset = { id: "a/001", emoji: "🦊", kind: "static", files, alt: { short }, nsfw: true, meta: true };
  const small = searchIndexes([
    { pack: { slug: "a" }, stickers: [asset, { ...asset, nsfw: false, meta: false }] },
  ]);
  expect(small.get("search/items.json")).toMatchObject({
    items: [
      [0, "001", 0, "0123456789ab", 0, 0, 3],
      [0, "001", 0, "0123456789ab"],
    ],
  });
  expect(small.get("search/text.ru.json")).toEqual({ version: 1, language: "ru", items: ["Лиса", "Лиса"] });
});

it("fills the examples of llms.txt", async () => {
  const text = await renderLlms(
    catalogs,
    new Map([...componentIndexes(catalogs, "https://sticks.cfb.wtf"), ...indexes]),
  );
  expect(text).not.toContain("{{");
  for (const [, block] of text.matchAll(/```json\n([\s\S]*?)```/gu))
    expect(() => JSON.parse(block!)).not.toThrow();
  for (const [, field] of text.matchAll(/^\| `(\w+)` \| `</gmu)) {
    expect(catalogs.some(({ stickers }) => stickers.some(({ files }) => field! in files))).toBe(true);
  }
});
